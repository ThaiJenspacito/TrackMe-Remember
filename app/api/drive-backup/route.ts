import { NextRequest, NextResponse } from 'next/server';
import {
  formatBackupFilename,
  parseAndValidateBackupPayload,
} from '@/lib/backup-engine';

const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';

function extractBearerToken(req: NextRequest): string | null {
  const header = req.headers.get('Authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1] : null;
}

function isValidDriveFileId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{8,128}$/.test(id);
}

/**
 * GET /api/drive-backup
 * - Without ?fileId: lists Supplement Reminder backup JSON files in the user's Google Drive.
 * - With ?fileId=<id>: downloads and validates the selected backup file for restore.
 */
export async function GET(req: NextRequest) {
  const token = extractBearerToken(req);
  if (!token) {
    return NextResponse.json(
      { error: 'Bitte melde dich zuerst mit Google an, um auf Google Drive zuzugreifen.' },
      { status: 401 }
    );
  }

  const fileId = req.nextUrl.searchParams.get('fileId');

  try {
    if (fileId) {
      if (!isValidDriveFileId(fileId)) {
        return NextResponse.json({ error: 'Ungültige Google-Drive-Datei-ID.' }, { status: 400 });
      }

      const downloadRes = await fetch(
        `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?alt=media`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        }
      );

      if (!downloadRes.ok) {
        const status = downloadRes.status === 401 ? 401 : 502;
        return NextResponse.json(
          {
            error:
              status === 401
                ? 'Deine Google-Sitzung ist abgelaufen. Bitte melde dich erneut an.'
                : 'Die Backup-Datei konnte nicht aus Google Drive geladen werden.',
          },
          { status }
        );
      }

      const rawText = await downloadRes.text();
      const validated = parseAndValidateBackupPayload(rawText);
      if (!validated.ok) {
        return NextResponse.json({ error: validated.error }, { status: 422 });
      }

      return NextResponse.json({ payload: validated.payload });
    }

    const query = encodeURIComponent(
      "name contains 'supplement-reminder-backup' and mimeType='application/json' and trashed=false"
    );
    const fields = encodeURIComponent('files(id,name,modifiedTime,size)');
    const listRes = await fetch(
      `${DRIVE_FILES_API}?q=${query}&orderBy=modifiedTime%20desc&pageSize=15&fields=${fields}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      }
    );

    if (!listRes.ok) {
      const status = listRes.status === 401 ? 401 : 502;
      return NextResponse.json(
        {
          error:
            status === 401
              ? 'Deine Google-Sitzung ist abgelaufen. Bitte melde dich erneut an.'
              : 'Backups konnten nicht aus Google Drive abgerufen werden.',
        },
        { status }
      );
    }

    const data = (await listRes.json()) as {
      files?: Array<{ id: string; name: string; modifiedTime: string; size?: string }>;
    };

    return NextResponse.json({ files: data.files ?? [] });
  } catch {
    return NextResponse.json(
      { error: 'Verbindung zu Google Drive fehlgeschlagen.' },
      { status: 502 }
    );
  }
}

/**
 * POST /api/drive-backup
 * Creates a new JSON backup file in Google Drive using multipart upload.
 */
export async function POST(req: NextRequest) {
  const token = extractBearerToken(req);
  if (!token) {
    return NextResponse.json(
      { error: 'Bitte melde dich zuerst mit Google an.' },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as { payload?: unknown; filename?: string };
    const validated = parseAndValidateBackupPayload(body.payload);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const safeFilename =
      typeof body.filename === 'string' &&
      /^supplement-reminder-backup-[a-zA-Z0-9_-]+\.json$/.test(body.filename.trim())
        ? body.filename.trim()
        : formatBackupFilename();

    const metadata = {
      name: safeFilename,
      mimeType: 'application/json',
      description: 'Supplement Reminder Backup (Supplements, Morgenroutinen, Wasseraufnahme & Einstellungen)',
    };

    const boundary = `sr_backup_${Date.now()}`;
    const multipartBody = [
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(metadata),
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(validated.payload, null, 2),
      `--${boundary}--`,
      '',
    ].join('\r\n');

    const uploadRes = await fetch(
      `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id,name,modifiedTime,size`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      }
    );

    if (!uploadRes.ok) {
      const status = uploadRes.status === 401 ? 401 : 502;
      return NextResponse.json(
        {
          error:
            status === 401
              ? 'Deine Google-Sitzung ist abgelaufen. Bitte melde dich erneut an.'
              : 'Backup konnte nicht in Google Drive gespeichert werden.',
        },
        { status }
      );
    }

    const file = await uploadRes.json();
    return NextResponse.json({ file }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Fehler beim Hochladen des Backups zu Google Drive.' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/drive-backup?fileId=<id>
 * Removes a specific app-created backup file from Google Drive.
 */
export async function DELETE(req: NextRequest) {
  const token = extractBearerToken(req);
  if (!token) {
    return NextResponse.json(
      { error: 'Bitte melde dich zuerst mit Google an.' },
      { status: 401 }
    );
  }

  const fileId = req.nextUrl.searchParams.get('fileId');
  if (!fileId || !isValidDriveFileId(fileId)) {
    return NextResponse.json({ error: 'Ungültige Datei-ID.' }, { status: 400 });
  }

  try {
    const deleteRes = await fetch(
      `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (!deleteRes.ok && deleteRes.status !== 204) {
      const status = deleteRes.status === 401 ? 401 : 502;
      return NextResponse.json(
        {
          error:
            status === 401
              ? 'Deine Google-Sitzung ist abgelaufen. Bitte melde dich erneut an.'
              : 'Backup-Datei konnte nicht gelöscht werden.',
        },
        { status }
      );
    }

    return NextResponse.json({ deleted: true, fileId });
  } catch {
    return NextResponse.json(
      { error: 'Verbindung zu Google Drive fehlgeschlagen.' },
      { status: 502 }
    );
  }
}

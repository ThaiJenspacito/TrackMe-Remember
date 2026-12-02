import type { AppIconBadgeMode } from '@/types/supplement';

export interface AppBadgeState {
  takenCount: number;
  totalCount: number;
  remainingCount: number;
  percentage: number;
  isComplete: boolean;
  mode: AppIconBadgeMode;
  /** Numeric value passed to navigator.setAppBadge() (null = clear badge). */
  nativeBadgeCount: number | null;
  /** Short badge text shown on the simulated smartphone home-screen icon. */
  iconBadgeLabel: string | null;
  /** German summary for UI hints and accessibility labels. */
  statusSummaryDE: string;
}

export interface NavigatorWithBadging {
  setAppBadge?: (contents?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
}

export interface BadgeSyncResult {
  nativeApiSupported: boolean;
  appliedCount: number | null;
  mode: 'native-badge' | 'favicon-only';
}

export function computeAppBadgeState(params: {
  takenCount: number;
  totalCount: number;
  percentage: number;
  mode?: AppIconBadgeMode;
  enabled?: boolean;
}): AppBadgeState {
  const safeTotal = Math.max(0, Math.round(params.totalCount));
  const safeTaken = Math.max(0, Math.min(safeTotal, Math.round(params.takenCount)));
  const remainingCount = Math.max(0, safeTotal - safeTaken);
  const clampedPct = Math.max(0, Math.min(100, Math.round(params.percentage)));
  const isComplete = safeTotal > 0 && remainingCount === 0;
  const mode: AppIconBadgeMode = params.mode ?? 'remaining';
  const enabled = params.enabled !== false;

  if (!enabled || safeTotal === 0) {
    return {
      takenCount: safeTaken,
      totalCount: safeTotal,
      remainingCount,
      percentage: clampedPct,
      isComplete,
      mode,
      nativeBadgeCount: null,
      iconBadgeLabel: null,
      statusSummaryDE: !enabled
        ? 'App-Icon-Badge deaktiviert'
        : 'Keine fälligen Supplements heute',
    };
  }

  if (mode === 'percentage') {
    const nativeBadgeCount = clampedPct > 0 ? clampedPct : null;
    return {
      takenCount: safeTaken,
      totalCount: safeTotal,
      remainingCount,
      percentage: clampedPct,
      isComplete,
      mode,
      nativeBadgeCount,
      iconBadgeLabel: `${clampedPct}%`,
      statusSummaryDE: isComplete
        ? '100 % Tagesziel erreicht'
        : `${clampedPct} % Fortschritt auf dem App-Icon`,
    };
  }

  // Default mode: 'remaining' (native iOS/Android standard: shows open count, clears when 0)
  return {
    takenCount: safeTaken,
    totalCount: safeTotal,
    remainingCount,
    percentage: clampedPct,
    isComplete,
    mode,
    nativeBadgeCount: remainingCount > 0 ? remainingCount : null,
    iconBadgeLabel: remainingCount > 0 ? String(remainingCount) : null,
    statusSummaryDE: isComplete
      ? 'Alle erledigt · Badge ausgeblendet'
      : remainingCount === 1
        ? '1 offene Einnahme am App-Icon'
        : `${remainingCount} offene Einnahmen am App-Icon`,
  };
}

/**
 * Generates a crisp dynamic SVG favicon representing the Bio-Tagesziel progress ring
 * plus an optional corner badge dot/number so browser tabs and shortcuts mirror progress live.
 */
export function buildDynamicProgressFaviconSvg(params: {
  percentage: number;
  remainingCount: number;
  isComplete: boolean;
  enabled?: boolean;
}): string {
  const clampedPct = Math.max(0, Math.min(100, Math.round(params.percentage)));
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const offset = +(circumference - (clampedPct / 100) * circumference).toFixed(2);
  const showBadge = params.enabled !== false && params.remainingCount > 0;
  const badgeText = params.remainingCount > 9 ? '9+' : String(params.remainingCount);

  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
    '<rect width="64" height="64" rx="15" fill="#070B14"/>',
    `<circle cx="32" cy="32" r="${radius}" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="6"/>`,
    `<circle cx="32" cy="32" r="${radius}" fill="none" stroke="${
      params.isComplete ? '#34D399' : '#10B981'
    }" stroke-width="6" stroke-linecap="round" stroke-dasharray="${circumference.toFixed(
      2
    )}" stroke-dashoffset="${offset}" transform="rotate(-90 32 32)"/>`,
    params.isComplete
      ? '<path d="M24 33l5 5 11-12" fill="none" stroke="#34D399" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
      : `<text x="32" y="36" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#F8FAFC">${clampedPct}%</text>`,
    showBadge
      ? `<circle cx="51" cy="13" r="11" fill="#10B981" stroke="#070B14" stroke-width="2.5"/><text x="51" y="17" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#042F2E">${badgeText}</text>`
      : '',
    '</svg>',
  ].join('');
}

/**
 * Syncs the native smartphone / PWA App Icon Badge via the Web App Badging API
 * (supported on iOS 16.4+ Home Screen Web Apps, Android Chrome, and Desktop PWAs).
 */
export async function syncNativeAppIconBadge(
  badgeState: AppBadgeState,
  nav?: NavigatorWithBadging | null
): Promise<BadgeSyncResult> {
  const targetNav: NavigatorWithBadging | null =
    nav !== undefined
      ? nav
      : typeof navigator !== 'undefined'
        ? (navigator as unknown as NavigatorWithBadging)
        : null;

  const hasApi =
    Boolean(targetNav) &&
    typeof targetNav?.setAppBadge === 'function' &&
    typeof targetNav?.clearAppBadge === 'function';

  if (!hasApi || !targetNav) {
    return {
      nativeApiSupported: false,
      appliedCount: null,
      mode: 'favicon-only',
    };
  }

  try {
    if (badgeState.nativeBadgeCount !== null && badgeState.nativeBadgeCount > 0) {
      await targetNav.setAppBadge!(badgeState.nativeBadgeCount);
      return {
        nativeApiSupported: true,
        appliedCount: badgeState.nativeBadgeCount,
        mode: 'native-badge',
      };
    }

    await targetNav.clearAppBadge!();
    return {
      nativeApiSupported: true,
      appliedCount: 0,
      mode: 'native-badge',
    };
  } catch {
    return {
      nativeApiSupported: false,
      appliedCount: null,
      mode: 'favicon-only',
    };
  }
}

/**
 * Updates the live browser tab icon so the Bio-Tagesziel progress ring is reflected
 * even when running inside a regular browser tab before home-screen installation.
 */
export function syncDynamicDocumentFavicon(badgeState: AppBadgeState, enabled: boolean): void {
  if (typeof document === 'undefined') return;
  try {
    const svg = buildDynamicProgressFaviconSvg({
      percentage: badgeState.percentage,
      remainingCount: badgeState.remainingCount,
      isComplete: badgeState.isComplete,
      enabled,
    });
    const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    let link = document.querySelector<HTMLLinkElement>('link[data-dynamic-bio-favicon="true"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/svg+xml';
      link.setAttribute('data-dynamic-bio-favicon', 'true');
      document.head.appendChild(link);
    }
    link.href = encoded;
  } catch {
    // Non-critical DOM fallback
  }
}

#!/usr/bin/env bash
set -euo pipefail

# Health Planner — Android APK Build Script (Google Bubblewrap TWA)
# Voraussetzungen auf deinem PC/Mac: Node.js 18+, JDK 17+, Android SDK (Bubblewrap lädt es auf Wunsch automatisch).

echo "Health Planner Android APK Build wird vorbereitet..."

if [ ! -f "./twa-manifest.json" ]; then
  echo "Fehler: twa-manifest.json nicht gefunden."
  exit 1
fi

npx --yes @bubblewrap/cli update
npx --yes @bubblewrap/cli build

echo "Fertig! Die signierte APK liegt im Projektverzeichnis (app-release-signed.apk)."

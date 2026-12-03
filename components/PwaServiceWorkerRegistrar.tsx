'use client';

import { useEffect } from 'react';

const LEGACY_CACHE_NAMES = ['health-planner-v1'];

/**
 * Manages the Health Planner PWA service worker safely:
 * - Always purges legacy v1 caches that previously cached /_next/static/chunks/*.js.
 * - On ephemeral dev preview hosts (localhost / ais-dev-*), unregisters any active SW
 *   so hot rebuilds never hit stale JS chunk mismatches.
 * - On published hosts, registers /sw.js with updateViaCache: 'none' for PWA installability.
 */
export default function PwaServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Immediately wipe any legacy v1 cache that may contain stale Next.js chunks
    if ('caches' in window) {
      for (const legacyName of LEGACY_CACHE_NAMES) {
        caches.delete(legacyName).catch(() => undefined);
      }
    }

    if (!('serviceWorker' in navigator)) return;

    const host = window.location.hostname;
    const isDevPreviewHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('ais-dev-');

    if (isDevPreviewHost) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(registrations.map((reg) => reg.unregister()))
        )
        .catch(() => undefined);
      return;
    }

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((reg) => reg.update().catch(() => undefined))
      .catch(() => {
        // Ignore registration issues in restricted preview iframes
      });
  }, []);

  return null;
}

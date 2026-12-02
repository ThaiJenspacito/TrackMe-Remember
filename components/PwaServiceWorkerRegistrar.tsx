'use client';

import { useEffect } from 'react';

/**
 * Registers the Health Planner PWA service worker so Android Chrome
 * and PWABuilder detect full installability and offline support.
 */
export default function PwaServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .catch(() => {
        // Ignore registration issues in restricted preview iframes
      });
  }, []);

  return null;
}

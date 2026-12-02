import type { Metadata, Viewport } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import PwaServiceWorkerRegistrar from '@/components/PwaServiceWorkerRegistrar';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jbmono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Health Planner — Chronobiologische Bio-Health Planung',
  description:
    'Mobile-first Bio-Health App für intelligente Supplement-Einnahmeplanung mit Dual-Foto-KI-Scan, Chronobiologie-Optimierung sowie Push- und E-Mail-Erinnerungen.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Health Planner',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Health Planner',
    description:
      'Mobile-first Bio-Health App für intelligente Supplement-Einnahmeplanung mit Dual-Foto-KI-Scan, Chronobiologie-Optimierung sowie Push- und E-Mail-Erinnerungen.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Health Planner',
    description:
      'Mobile-first Bio-Health App für intelligente Supplement-Einnahmeplanung mit Dual-Foto-KI-Scan, Chronobiologie-Optimierung sowie Push- und E-Mail-Erinnerungen.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#070B14',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="de"
      className={`${plusJakartaSans.variable} ${dmSans.variable} ${jetbrainsMono.variable} dark`}
    >
      <body
        suppressHydrationWarning
        className="font-sans bg-[#04070E] text-slate-50 antialiased selection:bg-emerald-500/30 selection:text-emerald-100 overflow-x-hidden"
      >
        <PwaServiceWorkerRegistrar />
        {children}
      </body>
    </html>
  );
}

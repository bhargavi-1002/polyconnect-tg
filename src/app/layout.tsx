import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { PwaRegister } from '@/components/PwaRegister';
import { BottomNav } from '@/components/BottomNav';
import { SideNav } from '@/components/SideNav';

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0a0a0f',
};

export const metadata: Metadata = {
  title: 'SBTET Connect — Telangana Polytechnic Attendance Companion',
  description:
    'Check your Telangana Polytechnic (SBTET) attendance and eligibility status in seconds.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SBTET Connect',
  },
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icon-192.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${jakarta.variable} dark h-full antialiased`}>
      <body className="min-h-full bg-[#0a0a0f] text-[#f5f5f7] pb-20 md:pb-0">
        <ThemeProvider>
          <PwaRegister />
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-2xl focus:bg-[#c8ff4d] focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-[#0a0a0f]"
          >
            Skip to main content
          </a>
          <div className="min-h-screen flex flex-col md:flex-row">
            <SideNav />
            <div className="flex-1 min-w-0 flex flex-col">{children}</div>
          </div>
          <BottomNav />
        </ThemeProvider>
      </body>
    </html>
  );
}

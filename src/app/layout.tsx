import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { PwaRegister } from '@/components/PwaRegister';
import { BottomNav } from '@/components/BottomNav';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#3730A3' },
    { media: '(prefers-color-scheme: dark)', color: '#0B1120' },
  ],
};

export const metadata: Metadata = {
  title: 'SBTET Connect — Telangana Polytechnic Attendance Companion',
  description:
    'Check your Telangana Polytechnic (SBTET) attendance and safety status in seconds.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'SBTET Connect',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-50 pb-16 sm:pb-0">
        <ThemeProvider>
          <PwaRegister />
          {children}
          <BottomNav />
        </ThemeProvider>
      </body>
    </html>
  );
}

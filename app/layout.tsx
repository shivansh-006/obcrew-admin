import type { Metadata, Viewport } from 'next';
import { geistSans, microgrammaBold } from '@/lib/fonts';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { MotionProvider } from '@/components/providers/MotionProvider';
import { ToastProvider } from '@/components/providers/ToastProvider';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#0E1715',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'OBCrew Admin · Fleet Operations Command',
  description: 'Mission Control for ObCrew Chauffeur Dispatch, Roadside Mechanics, and Fleet Agency Operations',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${microgrammaBold.variable}`}>
      <body className="font-sans antialiased bg-[#D0DDD4] text-[#101817] min-h-screen">
        <MotionProvider>
          <QueryProvider>
            <ToastProvider>{children}</ToastProvider>
          </QueryProvider>
        </MotionProvider>
      </body>
    </html>
  );
}

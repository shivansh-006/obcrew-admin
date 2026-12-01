import type { Metadata } from 'next';
import { geistSans, microgrammaBold } from '@/lib/fonts';
import { QueryProvider } from '@/components/providers/QueryProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'OBCrew Admin',
  description: 'Mission Control for ObCrew Chauffeur Dispatch, Roadside Mechanics, and Fleet Agency Operations',
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/ObriveLogo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${microgrammaBold.variable}`}>
      <body className="font-sans antialiased bg-[#FAFBFC] min-h-screen">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}

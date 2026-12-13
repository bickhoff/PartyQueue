import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/manrope';
import '@fontsource-variable/noto-serif';
import './globals.css';
import ToastContainer from '@/components/Toast';

export const metadata: Metadata = {
  title: 'PartyQueue',
  description: 'Die Party-Jukebox: Songs wünschen, abstimmen und Fotos teilen.',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'PartyQueue' },
};

export const viewport: Viewport = { themeColor: '#110d0d' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de">
      <body className="bg-background text-on-background font-body antialiased">
        {children}
        <ToastContainer />
      </body>
    </html>
  );
}

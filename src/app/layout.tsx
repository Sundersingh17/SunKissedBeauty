import type { Metadata } from 'next';
import { Fraunces, Manrope } from 'next/font/google';
import './globals.css';
import WhatsAppButton from '@/components/WhatsAppButton';
import AuthSessionProvider from '@/components/AuthSessionProvider';

const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', style: ['normal', 'italic'] });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' });

export const metadata: Metadata = {
  title: 'SunKissed Beauty — Radiance, by Appointment',
  description: 'Bridal & editorial beauty studio: manicure, pedicure, facials and bridal makeup, bookable online.',
  openGraph: {
    title: 'SunKissed Beauty — Radiance, by Appointment',
    description: 'Bridal & editorial beauty studio: manicure, pedicure, facials and bridal makeup, bookable online.',
    type: 'website',
    // Without this, sharing the site link on WhatsApp/iMessage/social shows no preview
    // image at all — this is the same logo now used for the header and site icon.
    images: ['/logo-full.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${manrope.variable}`}>
      <body className="font-body">
        <AuthSessionProvider>
          {children}
          <WhatsAppButton />
        </AuthSessionProvider>
      </body>
    </html>
  );
}

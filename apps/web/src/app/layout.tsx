import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://nexusbot.gg'),
  title: { default: 'Nexus Bot — The Ultimate Discord Bot', template: '%s | Nexus Bot' },
  description: 'The most powerful all-in-one Discord bot. Advanced moderation, economy, games, tickets, leveling and more for your server.',
  keywords: ['discord bot', 'moderation bot', 'economy bot', 'leveling bot', 'ticket bot', 'discord server management'],
  authors: [{ name: 'Nexus Team', url: 'https://nexusbot.gg' }],
  openGraph: { type: 'website', locale: 'en_US', url: 'https://nexusbot.gg', siteName: 'Nexus Bot', images: [{ url: '/og.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', creator: '@nexusbotgg' },
  robots: { index: true, follow: true },
  icons: { icon: '/favicon.ico', apple: '/apple-touch-icon.png' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

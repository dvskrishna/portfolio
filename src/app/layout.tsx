import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AskLauncher } from '@/components/ask/AskLauncher';
import { Footer } from '@/components/Footer';
import { TopBar } from '@/components/TopBar';
import { content } from '@/content';
import { siteUrl } from '@/lib/site-url';
import { archivo, hanken } from '@/styles/fonts';
import '@/styles/tokens.css';

const { site } = content;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${site.name} · ${site.role}`, template: `%s · ${site.name}` },
  description: site.pitch,
  alternates: { types: { 'application/rss+xml': '/feed.xml' } },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${hanken.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <TopBar name={site.name} nav={site.nav} />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer />
        <AskLauncher ask={site.ask} email={site.email} principles={content.principles} faq={content.faq} />
      </body>
    </html>
  );
}

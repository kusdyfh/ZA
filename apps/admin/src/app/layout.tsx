import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { Fraunces, IBM_Plex_Sans_Arabic, Inter } from 'next/font/google';
import './globals.css';
import { ThemeInitScript } from '@za/ui';
import { Providers } from '@/lib/providers';
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  directionOf,
  isLocale,
  type Locale,
} from '@/lib/i18n/config';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

/**
 * The Arabic interface font. No size-adjusted fallback: next/font's would
 * be a plain local Arial, which would win over Inter for Latin text too.
 */
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
  adjustFontFallback: false,
});

// `cookies()` returns a promise since Next 15.
async function readLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

const APP_NAME: Record<Locale, string> = {
  ar: 'لوحة تحكم ZA Store',
  en: 'ZA Store Admin',
};

export async function generateMetadata(): Promise<Metadata> {
  const appName = APP_NAME[await readLocale()];
  return {
    title: {
      default: appName,
      template: `%s | ${appName}`,
    },
    description: 'ZA Store staff dashboard.',
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await readLocale();

  return (
    <html
      lang={locale}
      dir={directionOf(locale)}
      className={`${fraunces.variable} ${inter.variable} ${plexArabic.variable}`}
      suppressHydrationWarning
    >
      <head>
        <ThemeInitScript />
      </head>
      <body className="font-sans antialiased">
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}

import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/lib/providers';
import { fontStackVariables } from '@/lib/fonts/font-stacks';
import { getStoreFonts } from '@/features/cms/store-fonts';
import { getStoreContact } from '@/features/cms/store-contact';
import { StoreContactProvider } from '@/features/cms/store-contact-context';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { CartDrawer } from '@/features/cart/components/cart-drawer';

/**
 * The root layout sets the site-wide title template every other page's
 * `generateMetadata()` (via `lib/seo.ts`'s `buildMetadata`) inherits —
 * that helper only ever supplies a plain resolved title, never the
 * template itself (ADR 0022 §7).
 */
export const metadata: Metadata = {
  title: { default: 'ZA Store', template: '%s | ZA Store' },
  description:
    'Premium medical scrubs, lab coats, and accessories — soft, modern, and made for long shifts.',
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // ZA's fonts for Latin letters, the store's chosen Arabic fonts beside them,
  // and how customers reach the store (footer, contact page, order pages).
  const [fonts, contact] = await Promise.all([
    getStoreFonts(),
    getStoreContact(),
  ]);

  return (
    <html
      lang="en"
      style={fontStackVariables(fonts)}
      // The storefront is light-only: the ZA illustrated world has no dark
      // palette, so the theme is fixed rather than read from the OS or storage.
      data-theme="light"
    >
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <Providers>
          <StoreContactProvider contact={contact}>
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter contact={contact} />
            <CartDrawer />
          </StoreContactProvider>
        </Providers>
      </body>
    </html>
  );
}

import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';
import {
  formatContactPhone,
  SOCIAL_PLATFORM_DETAILS,
  socialUsernameOf,
  whatsappChatUrl,
  type StoreContact,
} from '@za/shared';
import { Logo } from '@/components/brand';
import { NO_STORE_CONTACT } from '@/features/cms/store-contact';
import { SocialIcon, WhatsAppIcon } from './social-icons';

// Just the one shop page: with a handful of products the store doesn't send
// shoppers through category or collection listings.
const SHOP_LINKS = [{ label: 'Shop', href: '/shop' }];

const SUPPORT_LINKS = [
  { label: 'FAQ', href: '/faq' },
  { label: 'Contact', href: '/contact' },
  { label: 'Track your order', href: '/track-order' },
  { label: 'Collaborate', href: '/collaborate' },
];

const ACCOUNT_LINKS = [
  { label: 'Sign in', href: '/login' },
  { label: 'Create account', href: '/register' },
  { label: 'Wishlist', href: '/account/wishlist' },
];

const LEGAL_LINKS = [
  { label: 'About', href: '/about' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms of Service', href: '/terms-of-service' },
];

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <div>
      <h3 className="text-brand-ink text-sm font-semibold dark:text-neutral-100">
        {title}
      </h3>
      <ul className="mt-3 flex flex-col gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-brand-mauve hover:text-brand-plum text-sm dark:text-neutral-400 dark:hover:text-pink-300"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const CONTACT_LINK =
  'text-brand-mauve hover:text-brand-plum inline-flex items-center gap-2 text-sm dark:text-neutral-400 dark:hover:text-pink-300';

/**
 * The store's email, phone, WhatsApp and address, then its social accounts:
 * each only when set on the admin's Contact & social page, so an empty one
 * leaves no trace.
 */
function FooterContact({ contact }: { contact: Readonly<StoreContact> }) {
  const whatsapp = contact.whatsapp ? whatsappChatUrl(contact.whatsapp) : null;
  return (
    <>
      {(contact.email || contact.phone || whatsapp || contact.address) && (
        <ul className="mt-4 flex flex-col gap-2">
          {contact.email && (
            <li>
              <a href={`mailto:${contact.email}`} className={CONTACT_LINK}>
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span dir="ltr">{contact.email}</span>
              </a>
            </li>
          )}
          {contact.phone && (
            <li>
              <a href={`tel:${contact.phone}`} className={CONTACT_LINK}>
                <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span dir="ltr">{formatContactPhone(contact.phone)}</span>
              </a>
            </li>
          )}
          {whatsapp && (
            <li>
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={CONTACT_LINK}
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                WhatsApp
                <span className="sr-only"> (opens WhatsApp)</span>
              </a>
            </li>
          )}
          {contact.address && (
            <li className="text-brand-mauve inline-flex items-center gap-2 text-sm dark:text-neutral-400">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span dir="auto">{contact.address}</span>
            </li>
          )}
        </ul>
      )}
      {contact.socials.length > 0 && (
        <ul
          aria-label="ZA Store on social media"
          className="mt-4 flex flex-wrap gap-2"
        >
          {contact.socials.map((link) => {
            const { name } = SOCIAL_PLATFORM_DETAILS[link.platform];
            const username = socialUsernameOf(link);
            return (
              <li key={link.platform}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={username ? `${name} ${username}` : name}
                  aria-label={`ZA Store on ${name}${username ? `, ${username}` : ''} (opens in a new tab)`}
                  className="bg-brand-blush text-brand-plum hover:bg-brand-petal-100 focus-visible:shadow-focus inline-flex h-9 w-9 items-center justify-center rounded-full outline-none dark:bg-neutral-800 dark:text-pink-300"
                >
                  <SocialIcon platform={link.platform} className="h-4 w-4" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

// ADR 0029 §11 — global chrome shared with pages outside this rollout's
// redesign, so it stays theme-aware (brand tokens for light mode, the
// pre-existing neutral dark palette for dark mode) rather than the
// homepage's fixed always-light surface.
export function SiteFooter({
  contact = NO_STORE_CONTACT,
}: {
  /** How customers reach the store; the root layout reads it. */
  contact?: Readonly<StoreContact>;
}) {
  return (
    <footer className="border-brand-petal-100 bg-brand-cream border-t dark:border-neutral-800 dark:bg-transparent">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-12 sm:px-6 md:grid-cols-5">
        <div className="col-span-2 md:col-span-1">
          <Logo variant="wordmark" className="h-16" />
          <p className="text-brand-mauve mt-3 max-w-xs text-sm dark:text-neutral-400">
            Premium medical scrubs, lab coats, and accessories — soft, modern,
            and made for long shifts.
          </p>
          <FooterContact contact={contact} />
        </div>
        <FooterColumn title="Shop" links={SHOP_LINKS} />
        <FooterColumn title="Support" links={SUPPORT_LINKS} />
        <FooterColumn title="Account" links={ACCOUNT_LINKS} />
        <FooterColumn title="Legal" links={LEGAL_LINKS} />
      </div>
      <div className="border-brand-petal-100 text-brand-mauve border-t px-4 py-6 text-center text-sm sm:px-6 dark:border-neutral-800 dark:text-neutral-400">
        © {new Date().getFullYear()} ZA Store. All rights reserved.
      </div>
    </footer>
  );
}

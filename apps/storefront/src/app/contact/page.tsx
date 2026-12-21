import type { Metadata } from 'next';
import { Mail, MapPin, Phone } from 'lucide-react';
import {
  formatContactPhone,
  SOCIAL_PLATFORM_DETAILS,
  socialUsernameOf,
  whatsappChatUrl,
} from '@za/shared';
import { QueryClient } from '@tanstack/react-query';
import { Heading, Text } from '@za/ui';
import { cmsPageQueryOptions } from '@/features/cms/api';
import { getStoreContact } from '@/features/cms/store-contact';
import { SocialIcon, WhatsAppIcon } from '@/components/social-icons';
import { WhatsAppChatLink } from '@/components/whatsapp-chat-link';
import { buildMetadata, SITE_URL } from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import { EditorialHeader } from '@/components/brand';
import { ContactForm } from './contact-form';

const SLUG = 'contact';

// This page falls back to static copy when the CMS is unreachable; without revalidation a build-time outage would freeze that fallback.
export const revalidate = 300;
const FALLBACK_INTRO =
  'Have a question about an order, sizing, or anything else? Send us a message and we’ll get back to you.';

export async function generateMetadata(): Promise<Metadata> {
  try {
    const queryClient = new QueryClient();
    const page = await queryClient.fetchQuery(cmsPageQueryOptions(SLUG));
    return buildMetadata({
      title: page.metaTitle ?? page.title,
      description: page.metaDescription ?? undefined,
      path: '/contact',
      image: page.ogImageUrl ?? undefined,
    });
  } catch {
    return buildMetadata({ title: 'Contact Us', path: '/contact' });
  }
}

const CONTACT_LINE =
  'text-brand-ink hover:text-brand-plum dark:text-brand-ink flex items-center gap-2';
const CONTACT_ICON = 'text-brand-plum dark:text-brand-plum h-4 w-4 shrink-0';

export default async function ContactPage() {
  const queryClient = new QueryClient();
  // Only what the store set on the admin's Contact & social page is shown.
  const contact = await getStoreContact();
  const whatsapp = contact.whatsapp ? whatsappChatUrl(contact.whatsapp) : null;
  const hasDetails = Boolean(
    contact.email || contact.phone || whatsapp || contact.address,
  );
  // The form sends through the visitor's own mail app, so it needs the
  // store's email; without one, WhatsApp takes its place (or nothing does).
  const side = contact.email ? (
    <ContactForm email={contact.email} />
  ) : contact.whatsapp ? (
    <div className="rounded-brand-lg border-brand-petal-100 bg-brand-paper flex flex-col items-start gap-4 border p-6">
      <p className="text-brand-ink dark:text-brand-ink text-lg font-semibold">
        Message us on WhatsApp
      </p>
      <p className="text-brand-mauve text-sm">
        Send us your question and we&rsquo;ll reply in the chat.
      </p>
      <WhatsAppChatLink phone={contact.whatsapp} message="Hello ZA Store, ">
        Chat on WhatsApp
      </WhatsAppChatLink>
    </div>
  ) : null;
  let title = 'Contact us';
  let intro: string = FALLBACK_INTRO;

  try {
    const page = await queryClient.fetchQuery(cmsPageQueryOptions(SLUG));
    title = page.title;
    intro = page.content || FALLBACK_INTRO;
  } catch {
    // Contact form itself has no CMS dependency — page still works with fallback copy.
  }

  return (
    <div className="bg-brand-cream">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ContactPage',
          name: title,
          url: `${SITE_URL}/contact`,
        }}
      />
      <EditorialHeader
        eyebrow="Say Hello"
        description="Questions about an order, sizing, or anything else — we'd love to hear from you."
      />
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <Heading
          level={2}
          as="h1"
          className="text-brand-ink dark:text-brand-ink mb-6"
        >
          {title}
        </Heading>
        <div
          className={
            side ? 'grid grid-cols-1 gap-12 md:grid-cols-2' : 'max-w-2xl'
          }
        >
          <div>
            <Text
              size="lg"
              className="text-brand-mauve dark:text-brand-mauve mb-6 whitespace-pre-wrap"
            >
              {intro}
            </Text>
            {hasDetails && (
              <ul className="flex flex-col gap-4 text-sm">
                {contact.email && (
                  <li>
                    <a
                      href={`mailto:${contact.email}`}
                      className={CONTACT_LINE}
                    >
                      <Mail className={CONTACT_ICON} aria-hidden="true" />
                      <span dir="ltr">{contact.email}</span>
                    </a>
                  </li>
                )}
                {contact.phone && (
                  <li>
                    <a href={`tel:${contact.phone}`} className={CONTACT_LINE}>
                      <Phone className={CONTACT_ICON} aria-hidden="true" />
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
                      className={CONTACT_LINE}
                    >
                      <WhatsAppIcon className={CONTACT_ICON} />
                      <span>
                        WhatsApp{' '}
                        <span dir="ltr">
                          {formatContactPhone(contact.whatsapp)}
                        </span>
                      </span>
                      <span className="sr-only"> (opens WhatsApp)</span>
                    </a>
                  </li>
                )}
                {contact.address && (
                  <li className="text-brand-ink dark:text-brand-ink flex items-center gap-2">
                    <MapPin className={CONTACT_ICON} aria-hidden="true" />
                    <span dir="auto">{contact.address}</span>
                  </li>
                )}
              </ul>
            )}
            {contact.socials.length > 0 && (
              <ul
                aria-label="ZA Store on social media"
                className="mt-6 flex flex-wrap gap-2"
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
                        className="rounded-brand-pill border-brand-petal-100 bg-brand-paper text-brand-plum hover:bg-brand-blush inline-flex items-center gap-2 border px-3 py-1.5 text-sm font-medium"
                      >
                        <SocialIcon
                          platform={link.platform}
                          className="h-4 w-4"
                        />
                        {name}
                        {/* The space keeps "Instagram @handle" two words for screen readers. */}
                        {username && (
                          <>
                            {' '}
                            <span
                              dir="ltr"
                              className="text-brand-mauve font-normal"
                            >
                              {username}
                            </span>
                          </>
                        )}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {side}
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Button, Input } from '@za/ui';
import { DEFAULT_HOMEPAGE_TEXTS, type HomepageTexts } from '@za/shared';
import { IllustrationBanner } from './illustration-banner';

/**
 * No email-list/newsletter backend exists (out of this epic's scope — no
 * new API routes are added). Rather than a dead `<form>`, this validates
 * client-side and shows a clear local confirmation state — presentation
 * only, no data is sent or persisted anywhere, matching this codebase's
 * existing precedent for backend-less forms (`ContactForm`'s `mailto:`).
 */
export function NewsletterSection({
  texts = DEFAULT_HOMEPAGE_TEXTS,
}: {
  /** The homepage texts; this reads its `newsletter.*` fields. */
  texts?: Readonly<HomepageTexts>;
}) {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const isValid = email.includes('@');

  function onSubmit(event: React.FormEvent) {
    // Belt and suspenders: `handleSubscribe` (the button's own onClick) is
    // the real submission path — this only guards against the Enter key
    // triggering a native GET-to-self navigation, which would otherwise
    // reset all component state.
    event.preventDefault();
  }

  function handleSubscribe() {
    if (!isValid) return;
    setSubmitted(true);
  }

  return (
    <IllustrationBanner
      tone="newsletter"
      eyebrow={texts['newsletter.eyebrow']}
      title={texts['newsletter.title']}
      description={texts['newsletter.text']}
    >
      {submitted ? (
        <p dir="auto" className="font-script text-2xl text-white">
          {texts['newsletter.thanks']}
        </p>
      ) : (
        <form
          onSubmit={onSubmit}
          className="flex w-full max-w-sm flex-col gap-3 sm:flex-row"
          noValidate
        >
          <Input
            type="email"
            placeholder="you@example.com"
            aria-label="Email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className="bg-white/95"
          />
          <Button
            type="button"
            onClick={handleSubscribe}
            className="rounded-brand-pill bg-brand-plum text-brand-paper hover:bg-brand-berry shrink-0"
          >
            <span dir="auto">{texts['newsletter.button']}</span>
          </Button>
        </form>
      )}
    </IllustrationBanner>
  );
}

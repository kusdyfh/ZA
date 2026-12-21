'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, Heading, Input } from '@za/ui';
import { WhatsAppChatLink } from '@/components/whatsapp-chat-link';
import { useStoreContact } from '@/features/cms/store-contact-context';

/** What the customer's WhatsApp message to the store starts with. */
export function forgotPasswordMessage(email: string): string {
  const trimmed = email.trim();
  return trimmed
    ? `Hello ZA Store, I forgot my password. My account email is ${trimmed}.`
    : 'Hello ZA Store, I forgot my password.';
}

/**
 * "Forgot password", phase 1: there is no automatic email yet, so the
 * customer asks the store on WhatsApp. Staff check the account and send a
 * one-time link to the phone number on it.
 */
export function ForgotPassword() {
  const { whatsapp } = useStoreContact();
  const [email, setEmail] = useState('');

  return (
    <div className="bg-brand-cream dark:bg-transparent">
      <div className="mx-auto flex max-w-sm flex-col gap-6 px-4 py-16 sm:px-6">
        <Heading
          level={2}
          as="h1"
          className="text-brand-ink text-center dark:text-neutral-50"
        >
          Forgot your password?
        </Heading>
        <Card className="rounded-brand-lg border-brand-petal-100 bg-brand-paper shadow-brand-tight dark:border-neutral-800 dark:bg-neutral-900 dark:shadow-none">
          <CardContent>
            {whatsapp ? (
              <div className="flex flex-col gap-4">
                <p className="text-brand-ink text-sm dark:text-neutral-200">
                  Message us on WhatsApp from the phone number on your account.
                  We&rsquo;ll check it&rsquo;s you and send a link to choose a
                  new password.
                </p>
                <Input
                  label="Your account email (optional)"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  helperText="We add it to your message so we find your account faster."
                />
                <WhatsAppChatLink
                  phone={whatsapp}
                  message={forgotPasswordMessage(email)}
                  className="justify-center"
                >
                  Ask on WhatsApp
                </WhatsAppChatLink>
                <p className="text-brand-mauve text-xs dark:text-neutral-400">
                  The link works once, for 30 minutes. We never ask for your
                  password.
                </p>
              </div>
            ) : (
              <p className="text-brand-ink text-sm dark:text-neutral-200">
                Get in touch and we&rsquo;ll help you back into your account:{' '}
                <Link
                  href="/contact"
                  className="text-brand-plum font-medium hover:underline dark:text-pink-300"
                >
                  contact us
                </Link>
                .
              </p>
            )}
          </CardContent>
        </Card>
        <p className="text-brand-mauve text-center text-sm dark:text-neutral-400">
          Remembered it?{' '}
          <Link
            href="/login"
            className="text-brand-plum font-medium hover:underline dark:text-pink-300"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

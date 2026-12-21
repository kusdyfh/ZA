'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Card, CardContent, Heading, Input } from '@za/ui';
import { ApiError, apiFetch } from '@/lib/api/client';

const schema = z
  .object({
    newPassword: z.string().min(10, 'Must be at least 10 characters'),
    confirmPassword: z.string().min(1, 'Type the password again'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'The passwords don’t match',
    path: ['confirmPassword'],
  });

type FormValues = z.infer<typeof schema>;

/** The secret travels in `#token=…`: a fragment never reaches a server or a log. */
export function readResetToken(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, '')).get('token');
  return token && /^[A-Za-z0-9_-]{20,200}$/.test(token) ? token : null;
}

const CARD =
  'rounded-brand-lg border-brand-petal-100 bg-brand-paper shadow-brand-tight dark:border-neutral-800 dark:bg-neutral-900 dark:shadow-none';
const LINK = 'text-brand-plum font-medium hover:underline dark:text-pink-300';

type State = 'reading' | 'missing' | 'ready' | 'expired' | 'done';

export function ResetPasswordForm() {
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<State>('reading');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const found = readResetToken(window.location.hash);
    setToken(found);
    setState(found ? 'ready' : 'missing');
    // Take the secret out of the address bar (and so out of history).
    if (window.location.hash) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search,
      );
    }
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), mode: 'onBlur' });

  const onSubmit = handleSubmit(async (values) => {
    if (!token) return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      await apiFetch<void>('/customers/auth/reset-password', {
        method: 'POST',
        auth: false,
        body: { token, newPassword: values.newPassword },
      });
      setToken(null);
      setState('done');
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.code === 'PASSWORD_RESET_LINK_INVALID'
      ) {
        setState('expired');
      } else {
        setFormError(
          error instanceof ApiError
            ? error.message
            : 'We couldn’t save your password. Please try again.',
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  });

  return (
    <div className="bg-brand-cream dark:bg-transparent">
      <div className="mx-auto flex max-w-sm flex-col gap-6 px-4 py-16 sm:px-6">
        <Heading
          level={2}
          as="h1"
          className="text-brand-ink text-center dark:text-neutral-50"
        >
          {state === 'done' ? 'Password changed' : 'Choose a new password'}
        </Heading>
        <Card className={CARD}>
          <CardContent>
            {state === 'ready' && (
              <form
                className="flex flex-col gap-4"
                onSubmit={onSubmit}
                noValidate
              >
                {formError && (
                  <p
                    role="alert"
                    className="bg-danger-500/10 text-danger-500 rounded-sm px-3 py-2 text-sm"
                  >
                    {formError}
                  </p>
                )}
                <Input
                  label="New password"
                  type="password"
                  autoComplete="new-password"
                  helperText="At least 10 characters."
                  errorText={errors.newPassword?.message}
                  {...register('newPassword')}
                />
                <Input
                  label="Type it again"
                  type="password"
                  autoComplete="new-password"
                  errorText={errors.confirmPassword?.message}
                  {...register('confirmPassword')}
                />
                <Button
                  type="submit"
                  isLoading={isSubmitting}
                  className="rounded-brand-pill bg-brand-plum text-brand-paper hover:bg-brand-berry"
                >
                  Save new password
                </Button>
              </form>
            )}
            {state === 'done' && (
              <div role="status" className="flex flex-col gap-4 text-sm">
                <p className="text-brand-ink dark:text-neutral-200">
                  Your new password is saved, and you&rsquo;ve been signed out
                  everywhere else. Sign in with it now.
                </p>
                <Link href="/login" className={LINK}>
                  Sign in
                </Link>
              </div>
            )}
            {(state === 'expired' || state === 'missing') && (
              <div role="alert" className="flex flex-col gap-4 text-sm">
                <p className="text-brand-ink dark:text-neutral-200">
                  {state === 'expired'
                    ? 'This link has expired or was already used.'
                    : 'This link is incomplete. Open it again from our WhatsApp message.'}
                </p>
                <Link href="/forgot-password" className={LINK}>
                  Ask for a new link
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

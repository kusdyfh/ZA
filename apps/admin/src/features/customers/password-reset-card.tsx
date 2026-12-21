'use client';

import { KeyRound } from 'lucide-react';
import { formatContactPhone, whatsappChatUrl } from '@za/shared';
import { Button, Callout, Card, Text } from '@za/ui';
import {
  defineMessages,
  useApiErrorMessage,
  useFormat,
  useMessages,
} from '@/lib/i18n';
import { useCreatePasswordResetLinkMutation } from './api';
import type { Customer } from './types';

const STOREFRONT_URL = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'http://localhost:3000'
).replace(/\/+$/, '');

/** The page the link opens; its secret rides in the #fragment, which no server or log sees. */
export function resetPasswordUrl(token: string): string {
  return `${STOREFRONT_URL}/reset-password#token=${encodeURIComponent(token)}`;
}

const messages = defineMessages(
  {
    title: 'Forgot password',
    description:
      'When the customer asks on WhatsApp, check that they wrote from the number on this account, then send them a link to choose a new password. The link goes only to that number and works once, within 30 minutes.',
    noPhone:
      'This account has no phone number, so a reset link can’t be sent to it.',
    create: 'Create a reset link',
    createAgain: 'Create a new link',
    ready: (time: string) =>
      `The link is ready. It works once, until ${time}. A new link cancels this one.`,
    send: 'Send on WhatsApp to',
    opensWhatsApp: '(opens WhatsApp)',
    message: (name: string, url: string) =>
      `Hello ${name}, here is your link to choose a new password for your ZA Store account:\n${url}\nIt works once, within 30 minutes. If you didn’t ask for it, ignore this message.`,
  },
  {
    title: 'نسيت كلمة المرور',
    description:
      'عندما يطلب العميل ذلك على واتساب، تأكد أنه راسلك من الرقم المسجل في هذا الحساب، ثم أرسل له رابطًا لاختيار كلمة مرور جديدة. الرابط يُرسل إلى هذا الرقم فقط، ويعمل مرة واحدة خلال 30 دقيقة.',
    noPhone:
      'لا يوجد رقم هاتف في هذا الحساب، لذلك لا يمكن إرسال رابط الاستعادة إليه.',
    create: 'إنشاء رابط استعادة',
    createAgain: 'إنشاء رابط جديد',
    ready: (time: string) =>
      `الرابط جاهز. يعمل مرة واحدة حتى ${time}. إنشاء رابط جديد يلغي هذا الرابط.`,
    send: 'إرسال على واتساب إلى',
    opensWhatsApp: '(يفتح واتساب)',
    message: (name: string, url: string) =>
      `مرحباً ${name}، هذا رابط اختيار كلمة مرور جديدة لحسابك في متجر ZA:\n${url}\nيعمل مرة واحدة خلال 30 دقيقة. إذا لم تطلبه فتجاهل هذه الرسالة.`,
  },
);

/**
 * "Forgot password", phase 1 (no automatic email yet): staff create a
 * one-time link for the account and send it on WhatsApp to the account's
 * own number. The link is never shown as text, only put in the message.
 */
export function PasswordResetCard({ customer }: { customer: Customer }) {
  const m = useMessages(messages);
  const format = useFormat();
  const describeError = useApiErrorMessage();
  const create = useCreatePasswordResetLinkMutation(customer.id);
  const link = create.data;
  const chatUrl = link
    ? whatsappChatUrl(
        link.phone,
        m.message(customer.firstName, resetPasswordUrl(link.token)),
      )
    : null;

  return (
    <Card className="mb-6">
      <section
        aria-labelledby="password-reset-title"
        className="flex flex-col gap-3"
      >
        <h2
          id="password-reset-title"
          className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-50"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          {m.title}
        </h2>
        <Text size="sm" muted>
          {m.description}
        </Text>
        {!customer.phone ? (
          <Callout tone="warning">{m.noPhone}</Callout>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant={link ? 'secondary' : 'primary'}
              size="sm"
              isLoading={create.isPending}
              onClick={() => create.mutate()}
            >
              {link ? m.createAgain : m.create}
            </Button>
            {link && chatUrl && (
              <a
                href={chatUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="focus-visible:shadow-focus inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-md bg-[#25D366] px-3 text-sm font-semibold text-[#0B3D1F] transition-colors hover:bg-[#20BD5A] focus-visible:outline-none"
              >
                <span>
                  {m.send}{' '}
                  <span dir="ltr">{formatContactPhone(link.phone)}</span>
                </span>
                <span className="sr-only"> {m.opensWhatsApp}</span>
              </a>
            )}
          </div>
        )}
        <div aria-live="polite">
          {link && (
            <p className="text-sm text-neutral-700 dark:text-neutral-300">
              {m.ready(format.dateTime(link.expiresAt))}
            </p>
          )}
        </div>
        {create.isError && (
          <p role="alert" className="text-danger-500 text-sm">
            {describeError(create.error)}
          </p>
        )}
      </section>
    </Card>
  );
}

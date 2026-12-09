'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Languages,
  ReceiptText,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardDescription, CardHeader, CardTitle } from '@za/ui';
import { cn } from '@za/shared';
import { PageHeader } from '@/components/page-header';
import {
  defineMessages,
  LOCALES,
  useLocale,
  useMessages,
  type Locale,
} from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Store Settings',
    languageTitle: 'Dashboard language',
    languageDescription:
      'Applies to this browser only, so each staff member can pick their own. Printed invoices have their own language, set in Invoice design.',
    invoiceTitle: 'Invoice design',
    invoiceDescription:
      'Logo, colours, paper size and the text printed on every order invoice.',
    openInvoiceDesign: 'Edit invoice design',
    securityTitle: 'Security',
    securityDescription:
      'Two-step verification for your own account: a code from your phone after your password.',
    openSecurity: 'Manage security',
    storeTitle: 'Store name, domain and currency',
    storeDescription:
      "These are set when the store is created and can't be changed here yet.",
  },
  {
    title: 'إعدادات المتجر',
    languageTitle: 'لغة لوحة التحكم',
    languageDescription:
      'تُطبَّق على هذا المتصفح فقط، ولكل موظف أن يختار لغته. أما الفاتورة المطبوعة فلها لغتها في «تصميم الفاتورة».',
    invoiceTitle: 'تصميم الفاتورة',
    invoiceDescription:
      'الشعار والألوان وحجم الورق والنصوص المطبوعة على فاتورة كل طلب.',
    openInvoiceDesign: 'تعديل تصميم الفاتورة',
    securityTitle: 'الأمان',
    securityDescription: 'التحقق بخطوتين لحسابك: رمز من هاتفك بعد كلمة المرور.',
    openSecurity: 'إدارة الأمان',
    storeTitle: 'اسم المتجر ونطاقه وعملته',
    storeDescription: 'تُضبط عند إنشاء المتجر، ولا يمكن تغييرها من هنا بعد.',
  },
);

/** Each language is named in itself, so it can be found whatever is showing now. */
const LANGUAGE_NAMES: Record<Locale, string> = {
  ar: 'العربية',
  en: 'English',
};

function CardIcon({ Icon }: { Icon: LucideIcon }) {
  return (
    <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-pink-50 text-pink-700 dark:bg-pink-900/30 dark:text-pink-200">
      <Icon className="h-5 w-5" aria-hidden="true" />
    </div>
  );
}

/** Arabic or English for the dashboard; the choice is kept per browser (a cookie). */
function LanguageCard() {
  const m = useMessages(messages);
  const router = useRouter();
  const { locale, setLocale } = useLocale();

  function choose(next: Locale) {
    if (next === locale) return;
    setLocale(next);
    // Re-render the server parts (the browser-tab title) in the new language.
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardIcon Icon={Languages} />
        <CardTitle>{m.languageTitle}</CardTitle>
        <CardDescription>{m.languageDescription}</CardDescription>
      </CardHeader>
      <div
        role="radiogroup"
        aria-label={m.languageTitle}
        className="inline-flex gap-1 rounded-md border border-neutral-300 p-1 dark:border-neutral-700"
      >
        {LOCALES.map((code) => {
          const isCurrent = code === locale;
          return (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={isCurrent}
              lang={code}
              onClick={() => choose(code)}
              className={cn(
                'focus-visible:shadow-focus h-9 rounded px-5 text-sm font-medium transition-colors focus-visible:outline-none',
                isCurrent
                  ? 'bg-pink-500 text-white shadow-sm dark:bg-pink-600'
                  : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800',
              )}
            >
              {LANGUAGE_NAMES[code]}
            </button>
          );
        })}
      </div>
    </Card>
  );
}

/**
 * Settings: the dashboard language (per browser), the invoice design (its
 * own page), your own two-step verification (its own page), and the
 * store's name, domain and currency — still resolved
 * server-side from a single seeded row with no edit endpoint, so that card
 * only says so.
 */
export default function SettingsPage() {
  const m = useMessages(messages);
  return (
    <div>
      <PageHeader title={m.title} />
      <div className="grid max-w-4xl gap-4 md:grid-cols-2">
        <LanguageCard />
        <Card>
          <CardHeader>
            <CardIcon Icon={ReceiptText} />
            <CardTitle>{m.invoiceTitle}</CardTitle>
            <CardDescription>{m.invoiceDescription}</CardDescription>
          </CardHeader>
          <Link
            href="/settings/invoice"
            className="focus-visible:shadow-focus inline-flex h-10 items-center justify-center rounded-md bg-pink-500 px-4 text-base font-medium text-white shadow-sm transition-colors hover:bg-pink-600 focus-visible:outline-none dark:bg-pink-600 dark:hover:bg-pink-500"
          >
            {m.openInvoiceDesign}
          </Link>
        </Card>
        <Card>
          <CardHeader>
            <CardIcon Icon={ShieldCheck} />
            <CardTitle>{m.securityTitle}</CardTitle>
            <CardDescription>{m.securityDescription}</CardDescription>
          </CardHeader>
          <Link
            href="/settings/security"
            className="focus-visible:shadow-focus inline-flex h-10 items-center justify-center rounded-md bg-pink-500 px-4 text-base font-medium text-white shadow-sm transition-colors hover:bg-pink-600 focus-visible:outline-none dark:bg-pink-600 dark:hover:bg-pink-500"
          >
            {m.openSecurity}
          </Link>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{m.storeTitle}</CardTitle>
            <CardDescription>{m.storeDescription}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}

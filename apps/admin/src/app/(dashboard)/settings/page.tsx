'use client';

import {
  Callout,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { defineMessages, useMessages } from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Store Settings',
    callout:
      "There's no backend support for store settings yet. The API resolves the store (name, domain, currency, locale) server-side from a single seeded row — nothing here is editable until a real Settings endpoint ships.",
    comingSoon: 'Coming soon',
    comingSoonDescription:
      'When a Store Settings API exists, this page will let you edit the store name, domain, default currency, and locale.',
    body: 'For now, `SETTINGS_MANAGE` is a seeded permission key with no route behind it — see the Permissions page for the full list of keys and which ones are backed by a real feature today.',
  },
  {
    title: 'إعدادات المتجر',
    callout:
      'لا يمكن تعديل إعدادات المتجر من هنا بعد. اسم المتجر ونطاقه وعملته ولغته مضبوطة مسبقًا في النظام.',
    comingSoon: 'قريبًا',
    comingSoonDescription:
      'ستتيح لك هذه الصفحة لاحقًا تعديل اسم المتجر ونطاقه والعملة واللغة الافتراضية.',
    body: 'إلى أن يحين ذلك، يمكنك مراجعة صفحة الصلاحيات لمعرفة الصلاحيات المتاحة وما يرتبط بها من ميزات.',
  },
);

/**
 * No Store/Settings controller exists anywhere in the API — `Store` is
 * resolved server-side, read-only, from a single seeded row, and
 * `PERMISSION_KEYS.SETTINGS_MANAGE` is seeded but never enforced by any
 * route (ADR 0019 §4). This is a disclosed placeholder, not a form that
 * would silently fail to persist.
 */
export default function SettingsPage() {
  const m = useMessages(messages);
  return (
    <div>
      <PageHeader title={m.title} />
      <Callout tone="warning" className="mb-6">
        {m.callout}
      </Callout>
      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>{m.comingSoon}</CardTitle>
          <CardDescription>{m.comingSoonDescription}</CardDescription>
        </CardHeader>
        <CardContent>{m.body}</CardContent>
      </Card>
    </div>
  );
}

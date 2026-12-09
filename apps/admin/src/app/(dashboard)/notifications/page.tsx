'use client';

import { useState } from 'react';
import {
  Badge,
  DataTable,
  ErrorState,
  ForbiddenState,
  Switch,
  Tabs,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import {
  useNotificationHistoryQuery,
  useNotificationPreferencesQuery,
  useSetNotificationPreferenceMutation,
} from '@/features/notifications/api';
import {
  NOTIFICATION_TYPES,
  NOTIFICATION_TYPE_LABELS,
} from '@/features/notifications/types';
import type { Notification } from '@/features/notifications/types';
import {
  commonMessages,
  defineMessages,
  labelFor,
  useApiErrorMessage,
  useFormat,
  useMessages,
  labelMap,
} from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Notifications',
    description:
      'Every order, review, and account email the store has sent — and who receives which alerts.',
    history: 'History',
    preferences: 'Preferences',
    couldNotUpdatePreference: 'Could not update preference',
    emailFor: (label: string) => `Email for ${label}`,
    type: 'Type',
    recipient: 'Recipient',
    subject: 'Subject',
    sent: 'Sent',
    noNotifications: 'No notifications yet',
    noNotificationsDescription:
      'Order, review, and account notifications will show up here as they happen.',
    typeLabels: NOTIFICATION_TYPE_LABELS,
    status: labelMap({}),
  },
  {
    title: 'الإشعارات',
    description:
      'كل رسائل البريد التي أرسلها المتجر عن الطلبات والتقييمات والحسابات — ومن يستلم كل تنبيه.',
    history: 'السجل',
    preferences: 'التفضيلات',
    couldNotUpdatePreference: 'تعذّر تحديث التفضيل',
    emailFor: (label: string) => `البريد الإلكتروني لـ «${label}»`,
    type: 'النوع',
    recipient: 'المستلم',
    subject: 'الموضوع',
    sent: 'تاريخ الإرسال',
    noNotifications: 'لا توجد إشعارات بعد',
    noNotificationsDescription:
      'ستظهر هنا إشعارات الطلبات والتقييمات والحسابات فور حدوثها.',
    typeLabels: {
      ORDER_PLACED_ADMIN_ALERT: 'تنبيه بطلب جديد',
      REVIEW_SUBMITTED_ADMIN_ALERT: 'تقييم جديد بانتظار المراجعة',
      ORDER_STATUS_CHANGED_CUSTOMER: 'تغيّر حالة الطلب (للعميل)',
      WELCOME_CUSTOMER: 'رسالة الترحيب (للعميل)',
      PASSWORD_RESET_REQUESTED: 'طلب إعادة تعيين كلمة المرور',
      ACCOUNT_LOCKED_ADMIN_ALERT: 'إيقاف الدخول بعد محاولات فاشلة',
    },
    status: {
      PENDING: 'قيد الإرسال',
      SENT: 'أُرسل',
      FAILED: 'فشل',
      SUPPRESSED: 'لم يُرسل',
    },
  },
);

const STATUS_TONE: Record<
  Notification['status'],
  'neutral' | 'success' | 'danger' | 'warning'
> = {
  PENDING: 'neutral',
  SENT: 'success',
  FAILED: 'danger',
  SUPPRESSED: 'warning',
};

function PreferencesTab() {
  const { data: preferences, isLoading } = useNotificationPreferencesQuery();
  const setPreference = useSetNotificationPreferenceMutation();
  const { showToast } = useToast();
  const m = useMessages(messages);
  const describeError = useApiErrorMessage();

  function isEnabled(type: string): boolean {
    return (
      preferences?.find((preference) => preference.type === type)?.enabled ??
      true
    );
  }

  async function toggle(type: string, enabled: boolean) {
    try {
      await setPreference.mutateAsync({ type, channel: 'EMAIL', enabled });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotUpdatePreference,
        description: describeError(error),
      });
    }
  }

  if (isLoading) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4 py-6">
      {NOTIFICATION_TYPES.map((type) => (
        <div
          key={type}
          className="flex items-center justify-between rounded-md border border-neutral-200 p-4 dark:border-neutral-800"
        >
          <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            {m.typeLabels[type]}
          </span>
          <Switch
            checked={isEnabled(type)}
            onChange={(enabled) => toggle(type, enabled)}
            label={m.emailFor(m.typeLabels[type] ?? type)}
          />
        </div>
      ))}
    </div>
  );
}

function HistoryTab() {
  const { data: notifications, isLoading } = useNotificationHistoryQuery();
  const m = useMessages(messages);
  const common = useMessages(commonMessages);
  const format = useFormat();

  return (
    <div className="py-6">
      <DataTable
        columns={[
          {
            key: 'type',
            header: m.type,
            render: (row: Notification) => m.typeLabels[row.type] ?? row.type,
          },
          {
            key: 'recipientEmail',
            header: m.recipient,
            render: (row: Notification) => row.recipientEmail ?? '—',
          },
          {
            key: 'subject',
            header: m.subject,
            render: (row: Notification) => row.subject,
          },
          {
            key: 'status',
            header: common.fields.status,
            render: (row: Notification) => (
              <Badge tone={STATUS_TONE[row.status]}>
                {labelFor(m.status, row.status)}
              </Badge>
            ),
          },
          {
            key: 'createdAt',
            header: m.sent,
            render: (row: Notification) => format.dateTime(row.createdAt),
          },
        ]}
        rows={notifications ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyTitle={m.noNotifications}
        emptyDescription={m.noNotificationsDescription}
      />
    </div>
  );
}

export default function NotificationsPage() {
  const [tab, setTab] = useState<'history' | 'preferences'>('history');
  const historyQuery = useNotificationHistoryQuery();
  const m = useMessages(messages);

  if (
    historyQuery.error instanceof ApiError &&
    historyQuery.error.status === 403
  ) {
    return (
      <div>
        <PageHeader title={m.title} />
        <ForbiddenState />
      </div>
    );
  }

  if (historyQuery.isError) {
    return <ErrorState />;
  }

  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
      <Tabs
        items={[
          { key: 'history', label: m.history },
          { key: 'preferences', label: m.preferences },
        ]}
        activeKey={tab}
        onChange={(key) => setTab(key as 'history' | 'preferences')}
      />
      {tab === 'history' ? <HistoryTab /> : <PreferencesTab />}
    </div>
  );
}

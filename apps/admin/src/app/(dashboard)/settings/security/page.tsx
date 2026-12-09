'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  Spinner,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import {
  useDisableTwoFactorMutation,
  useEnableTwoFactorMutation,
  useStartTwoFactorSetupMutation,
  useTwoFactorStatusQuery,
  type TwoFactorSetup,
} from '@/features/two-factor/api';
import {
  defineMessages,
  useApiErrorMessage,
  useFormat,
  useMessages,
} from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Security',
    description: 'Protect your own staff account.',
    twoFactorTitle: 'Two-step verification',
    twoFactorDescription:
      'After your password, sign-in also asks for a 6-digit code from an authenticator app on your phone, so a stolen password alone is not enough.',
    on: 'On',
    off: 'Off',
    onSince: 'On since {date}.',
    couldNotLoad: 'Could not load your security settings',
    setUp: 'Set up two-step verification',
    scanStep:
      '1. Open an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password…) and scan this code.',
    qrAlt: 'QR code for your authenticator app',
    manualKey: "Can't scan it? Enter this key in the app instead:",
    confirmStep:
      '2. Enter the 6-digit code the app now shows, to confirm it works.',
    code: 'Verification code',
    codeInvalid: 'Enter the 6-digit code',
    turnOn: 'Turn on',
    cancel: 'Cancel',
    enabledToast: 'Two-step verification is on',
    enabledToastDescription:
      'From your next sign-in, you will be asked for a code.',
    turnOffTitle: 'Turn off two-step verification',
    turnOffHint:
      'Enter your password and a current code from the app. If you lost your phone, ask a staff manager to reset it from the Staff page.',
    password: 'Password',
    passwordRequired: 'Enter your password',
    turnOff: 'Turn off',
    disabledToast: 'Two-step verification is off',
  },
  {
    title: 'الأمان',
    description: 'احمِ حساب الموظف الخاص بك.',
    twoFactorTitle: 'التحقق بخطوتين',
    twoFactorDescription:
      'بعد كلمة المرور يطلب تسجيل الدخول أيضًا رمزًا من 6 أرقام من تطبيق مصادقة على هاتفك، فلا تكفي كلمة مرور مسروقة وحدها.',
    on: 'مفعّل',
    off: 'غير مفعّل',
    onSince: 'مفعّل منذ {date}.',
    couldNotLoad: 'تعذّر تحميل إعدادات الأمان',
    setUp: 'إعداد التحقق بخطوتين',
    scanStep:
      '1. افتح تطبيق مصادقة (Google Authenticator أو Microsoft Authenticator أو 1Password…) وامسح هذا الرمز.',
    qrAlt: 'رمز QR لتطبيق المصادقة',
    manualKey: 'لا يمكنك المسح؟ أدخل هذا المفتاح في التطبيق بدلًا من ذلك:',
    confirmStep:
      '2. أدخل الرمز المكوّن من 6 أرقام الذي يظهر الآن في التطبيق للتأكد من أنه يعمل.',
    code: 'رمز التحقق',
    codeInvalid: 'أدخل الرمز المكوّن من 6 أرقام',
    turnOn: 'تفعيل',
    cancel: 'إلغاء',
    enabledToast: 'تم تفعيل التحقق بخطوتين',
    enabledToastDescription: 'سيُطلب منك رمز من تسجيل الدخول القادم.',
    turnOffTitle: 'إيقاف التحقق بخطوتين',
    turnOffHint:
      'أدخل كلمة المرور ورمزًا حاليًا من التطبيق. إذا فقدت هاتفك فاطلب من مدير الموظفين إعادة ضبطه من صفحة الموظفين.',
    password: 'كلمة المرور',
    passwordRequired: 'أدخل كلمة المرور',
    turnOff: 'إيقاف',
    disabledToast: 'تم إيقاف التحقق بخطوتين',
  },
);

const TWO_FACTOR_CODE = /^\d{3} ?\d{3}$/;

/** "JBSWY3DPEHPK3PXP" → "JBSW Y3DP EHPK 3PXP", easier to type by hand. */
function groupKey(secret: string): string {
  return secret.replace(/(.{4})/g, '$1 ').trim();
}

function CodeInput({
  label,
  value,
  onChange,
  errorText,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  errorText?: string;
}) {
  return (
    <Input
      label={label}
      type="text"
      dir="ltr"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={7}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      errorText={errorText}
      className="max-w-[12rem] text-center font-mono tracking-[0.3em]"
    />
  );
}

function SetupPanel({
  setup,
  onDone,
}: {
  setup: TwoFactorSetup;
  onDone: () => void;
}) {
  const m = useMessages(messages);
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const enable = useEnableTwoFactorMutation();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = code.trim();
    if (!TWO_FACTOR_CODE.test(trimmed)) {
      setError(m.codeInvalid);
      return;
    }
    setError(null);
    enable.mutate(trimmed, {
      onSuccess: () => {
        showToast({
          tone: 'success',
          title: m.enabledToast,
          description: m.enabledToastDescription,
        });
        onDone();
      },
      onError: (failure) => {
        setError(describeError(failure));
        setCode('');
      },
    });
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <p className="text-sm text-neutral-700 dark:text-neutral-300">
        {m.scanStep}
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element -- a data: URL made by the API, nothing to optimise */}
      <img
        src={setup.qrCodeDataUrl}
        alt={m.qrAlt}
        width={200}
        height={200}
        className="rounded-md border border-neutral-200 bg-white p-2 dark:border-neutral-700"
      />
      <div className="flex flex-col gap-1">
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {m.manualKey}
        </p>
        <code
          dir="ltr"
          className="w-fit select-all rounded-sm bg-neutral-100 px-2 py-1 font-mono text-sm text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100"
        >
          {groupKey(setup.secret)}
        </code>
      </div>
      <p className="text-sm text-neutral-700 dark:text-neutral-300">
        {m.confirmStep}
      </p>
      <CodeInput
        label={m.code}
        value={code}
        onChange={setCode}
        errorText={error ?? undefined}
      />
      <div className="flex gap-2">
        <Button type="submit" isLoading={enable.isPending}>
          {m.turnOn}
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          {m.cancel}
        </Button>
      </div>
    </form>
  );
}

function TurnOffForm() {
  const m = useMessages(messages);
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const disable = useDisableTwoFactorMutation();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = code.trim();
    const nextPasswordError = password ? null : m.passwordRequired;
    const nextCodeError = TWO_FACTOR_CODE.test(trimmed) ? null : m.codeInvalid;
    setPasswordError(nextPasswordError);
    setCodeError(nextCodeError);
    setFormError(null);
    if (nextPasswordError || nextCodeError) return;
    disable.mutate(
      { password, code: trimmed },
      {
        onSuccess: () => {
          showToast({ tone: 'success', title: m.disabledToast });
          setPassword('');
          setCode('');
        },
        onError: (failure) => {
          setFormError(describeError(failure));
          setCode('');
        },
      },
    );
  };

  return (
    <form
      className="flex flex-col gap-4 border-t border-neutral-200 pt-4 dark:border-neutral-800"
      onSubmit={onSubmit}
      noValidate
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
          {m.turnOffTitle}
        </h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {m.turnOffHint}
        </p>
      </div>
      {formError && (
        <p
          role="alert"
          className="bg-danger-500/10 text-danger-500 rounded-sm px-3 py-2 text-sm"
        >
          {formError}
        </p>
      )}
      <div className="max-w-sm">
        <Input
          label={m.password}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          errorText={passwordError ?? undefined}
        />
      </div>
      <CodeInput
        label={m.code}
        value={code}
        onChange={setCode}
        errorText={codeError ?? undefined}
      />
      <div>
        <Button
          type="submit"
          variant="destructive"
          isLoading={disable.isPending}
        >
          {m.turnOff}
        </Button>
      </div>
    </form>
  );
}

/** The signed-in staff member's own two-step verification (TOTP): set up, confirm, turn off. */
export default function SecuritySettingsPage() {
  const m = useMessages(messages);
  const format = useFormat();
  const describeError = useApiErrorMessage();
  const status = useTwoFactorStatusQuery();
  const startSetup = useStartTwoFactorSetupMutation();
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [setupError, setSetupError] = useState<string | null>(null);

  const beginSetup = () => {
    setSetupError(null);
    startSetup.mutate(undefined, {
      onSuccess: (result) => setSetup(result),
      onError: (failure) => setSetupError(describeError(failure)),
    });
  };

  const enabled = status.data?.enabled === true;

  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
      {status.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : status.isError || !status.data ? (
        <ErrorState
          title={m.couldNotLoad}
          description={describeError(status.error)}
        />
      ) : (
        <Card className="max-w-2xl">
          <CardHeader>
            <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-pink-50 text-pink-700 dark:bg-pink-900/30 dark:text-pink-200">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-2">
              <CardTitle>{m.twoFactorTitle}</CardTitle>
              <Badge tone={enabled ? 'success' : 'neutral'}>
                {enabled ? m.on : m.off}
              </Badge>
            </div>
            <CardDescription>
              {m.twoFactorDescription}
              {enabled && status.data.enabledAt && (
                <>
                  {' '}
                  {m.onSince.replace(
                    '{date}',
                    format.date(status.data.enabledAt),
                  )}
                </>
              )}
            </CardDescription>
          </CardHeader>
          {enabled ? (
            <TurnOffForm />
          ) : setup ? (
            <SetupPanel setup={setup} onDone={() => setSetup(null)} />
          ) : (
            <div className="flex flex-col gap-3">
              {setupError && (
                <p
                  role="alert"
                  className="bg-danger-500/10 text-danger-500 rounded-sm px-3 py-2 text-sm"
                >
                  {setupError}
                </p>
              )}
              <div>
                <Button onClick={beginSetup} isLoading={startSetup.isPending}>
                  {m.setUp}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

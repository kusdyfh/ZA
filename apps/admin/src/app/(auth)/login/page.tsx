'use client';

import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Card, CardContent, Input } from '@za/ui';
import { useAuth } from '@/lib/auth/auth-context';
import { ApiError } from '@/lib/api/client';
import { defineMessages, useApiErrorMessage, useMessages } from '@/lib/i18n';

const messages = defineMessages(
  {
    email: 'Email',
    password: 'Password',
    emailRequired: 'Email is required',
    emailInvalid: 'Enter a valid email',
    passwordRequired: 'Password is required',
    show: 'Show',
    hide: 'Hide',
    signIn: 'Sign in',
    signInFailed: 'Unable to sign in. Please try again.',
    twoFactorTitle: 'Two-step verification',
    twoFactorHint: 'Enter the 6-digit code from your authenticator app.',
    code: 'Verification code',
    codeInvalid: 'Enter the 6-digit code',
    verify: 'Verify',
    backToSignIn: 'Back to sign in',
    challengeExpired: 'That took too long. Sign in again.',
  },
  {
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    emailRequired: 'أدخل البريد الإلكتروني',
    emailInvalid: 'أدخل بريدًا إلكترونيًا صحيحًا',
    passwordRequired: 'أدخل كلمة المرور',
    show: 'إظهار',
    hide: 'إخفاء',
    signIn: 'تسجيل الدخول',
    signInFailed: 'تعذّر تسجيل الدخول. أعد المحاولة.',
    twoFactorTitle: 'التحقق بخطوتين',
    twoFactorHint: 'أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة.',
    code: 'رمز التحقق',
    codeInvalid: 'أدخل الرمز المكوّن من 6 أرقام',
    verify: 'تحقّق',
    backToSignIn: 'الرجوع إلى تسجيل الدخول',
    challengeExpired: 'انتهت مهلة التحقق. سجّل الدخول من جديد.',
  },
);

const TWO_FACTOR_CODE = /^\d{3} ?\d{3}$/;

function buildLoginSchema(m: (typeof messages)['en']) {
  return z.object({
    email: z.string().min(1, m.emailRequired).email(m.emailInvalid),
    password: z.string().min(1, m.passwordRequired),
  });
}

type LoginFormValues = z.infer<ReturnType<typeof buildLoginSchema>>;

export default function LoginPage() {
  const router = useRouter();
  const { login, completeTwoFactorLogin } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  // Set once the password was right but the account also needs a code.
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const m = useMessages(messages);
  const apiErrorMessage = useApiErrorMessage();
  const loginSchema = useMemo(() => buildLoginSchema(m), [m]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
  });

  const describeError = (error: unknown) =>
    error instanceof ApiError ? apiErrorMessage(error) : m.signInFailed;

  const onSubmit = handleSubmit(async (values) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      const outcome = await login(values.email, values.password);
      if (outcome.status === 'two-factor-required') {
        setChallengeToken(outcome.challengeToken);
        setCode('');
        setCodeError(null);
        return;
      }
      router.push('/');
    } catch (error) {
      setFormError(describeError(error));
    } finally {
      setIsSubmitting(false);
    }
  });

  const backToSignIn = (message: string | null = null) => {
    setChallengeToken(null);
    setCode('');
    setCodeError(null);
    setFormError(message);
  };

  const onSubmitCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!challengeToken) return;
    const trimmed = code.trim();
    if (!TWO_FACTOR_CODE.test(trimmed)) {
      setCodeError(m.codeInvalid);
      return;
    }
    setIsSubmitting(true);
    setFormError(null);
    setCodeError(null);
    try {
      await completeTwoFactorLogin(challengeToken, trimmed);
      router.push('/');
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.code === 'INVALID_TWO_FACTOR_CHALLENGE'
      ) {
        backToSignIn(m.challengeExpired);
      } else {
        setFormError(describeError(error));
        setCode('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const errorAlert = formError && (
    <p
      role="alert"
      className="bg-danger-500/10 text-danger-500 rounded-sm px-3 py-2 text-sm"
    >
      {formError}
    </p>
  );

  if (challengeToken) {
    return (
      <Card>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            onSubmit={onSubmitCode}
            noValidate
          >
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-50">
                {m.twoFactorTitle}
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                {m.twoFactorHint}
              </p>
            </div>
            {errorAlert}
            <Input
              label={m.code}
              name="code"
              type="text"
              dir="ltr"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              autoFocus
              value={code}
              onChange={(event) => setCode(event.target.value)}
              errorText={codeError ?? undefined}
              className="text-center font-mono tracking-[0.3em]"
            />
            <Button type="submit" isLoading={isSubmitting}>
              {m.verify}
            </Button>
            <button
              type="button"
              onClick={() => backToSignIn()}
              className="text-sm font-medium text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-100"
            >
              {m.backToSignIn}
            </button>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          {errorAlert}
          <Input
            label={m.email}
            type="email"
            dir="ltr"
            autoComplete="email"
            errorText={errors.email?.message}
            {...register('email')}
          />
          <div className="relative">
            <Input
              label={m.password}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              errorText={errors.password?.message}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute end-3 top-9 text-xs font-medium text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-100"
            >
              {showPassword ? m.hide : m.show}
            </button>
          </div>
          <Button type="submit" isLoading={isSubmitting}>
            {m.signIn}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

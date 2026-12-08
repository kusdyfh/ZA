'use client';

import { useMemo, useState } from 'react';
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
  },
);

function buildLoginSchema(m: (typeof messages)['en']) {
  return z.object({
    email: z.string().min(1, m.emailRequired).email(m.emailInvalid),
    password: z.string().min(1, m.passwordRequired),
  });
}

type LoginFormValues = z.infer<ReturnType<typeof buildLoginSchema>>;

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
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

  const onSubmit = handleSubmit(async (values) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      await login(values.email, values.password);
      router.push('/');
    } catch (error) {
      setFormError(
        error instanceof ApiError ? apiErrorMessage(error) : m.signInFailed,
      );
    } finally {
      setIsSubmitting(false);
    }
  });

  return (
    <Card>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          {formError && (
            <p
              role="alert"
              className="bg-danger-500/10 text-danger-500 rounded-sm px-3 py-2 text-sm"
            >
              {formError}
            </p>
          )}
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

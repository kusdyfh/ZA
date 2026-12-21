import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import { ForgotPassword } from './forgot-password';

export const metadata: Metadata = buildMetadata({
  title: 'Forgot your password?',
  path: '/forgot-password',
  noIndex: true,
});

export default function ForgotPasswordPage() {
  return <ForgotPassword />;
}

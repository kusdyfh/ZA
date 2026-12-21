import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import { ResetPasswordForm } from './reset-password-form';

export const metadata: Metadata = {
  ...buildMetadata({
    title: 'Choose a new password',
    path: '/reset-password',
    noIndex: true,
  }),
  // The link's secret is in the address's #fragment, which browsers never
  // send anywhere; this keeps even the page's address out of other sites' logs.
  referrer: 'no-referrer',
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}

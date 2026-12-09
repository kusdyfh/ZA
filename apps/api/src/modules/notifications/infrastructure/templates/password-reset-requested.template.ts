import type { PasswordResetRequestedEvent } from '../../../../infrastructure/events/domain-events';
import type { EmailMessage } from '../email/email-provider.port';
import { AuthPolicy } from '../../../auth/domain/policies/auth-policy';
import { escapeHtml } from './escape-html';

export function passwordResetRequestedTemplate(
  event: PasswordResetRequestedEvent,
  adminAppUrl: string,
): Omit<EmailMessage, 'to'> {
  const link = `${adminAppUrl}/reset-password?token=${event.rawToken}`;
  return {
    subject: 'Reset your ZA Store password',
    text: `We received a request to reset your password. Use this link within the next ${AuthPolicy.PASSWORD_RESET_TOKEN_TTL_MINUTES} minutes: ${link}\n\nIf you didn't request this, you can ignore this email.`,
    html: `<p>We received a request to reset your password.</p><p><a href="${escapeHtml(link)}">Reset your password</a> (the link expires in ${AuthPolicy.PASSWORD_RESET_TOKEN_TTL_MINUTES} minutes and works once).</p><p>If you didn't request this, you can ignore this email.</p>`,
  };
}

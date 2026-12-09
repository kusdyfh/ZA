import type { AccountLockedEvent } from '../../../../infrastructure/events/domain-events';
import type { EmailMessage } from '../email/email-provider.port';
import { escapeHtml } from './escape-html';

const ACCOUNT_LABELS: Record<AccountLockedEvent['accountType'], string> = {
  STAFF: 'staff (dashboard)',
  CUSTOMER: 'customer (store)',
};

/** Security alert: repeated failed sign-ins locked an email for a while. */
export function accountLockedAdminAlertTemplate(
  event: AccountLockedEvent,
): Omit<EmailMessage, 'to'> {
  const account = ACCOUNT_LABELS[event.accountType];
  const lockedUntil = new Date(event.lockedUntil).toUTCString();
  const ip = event.ipAddress ?? 'unknown';
  const lines = [
    `Email: ${event.email}`,
    `Account type: ${account}`,
    `Failed attempts: ${event.failedAttempts}`,
    `Locked until: ${lockedUntil}`,
    `Last attempt from IP: ${ip}`,
  ];
  return {
    subject: `Security alert: sign-ins locked for ${event.email}`,
    text:
      `Repeated failed sign-in attempts locked this email for a while.\n\n${lines.join('\n')}\n\n` +
      'If this was not the account owner, someone may be guessing the password. ' +
      'The lock lifts on its own; nothing was changed on the account.',
    html:
      '<p>Repeated failed sign-in attempts locked this email for a while.</p>' +
      `<ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>` +
      '<p>If this was not the account owner, someone may be guessing the password. ' +
      'The lock lifts on its own; nothing was changed on the account.</p>',
  };
}

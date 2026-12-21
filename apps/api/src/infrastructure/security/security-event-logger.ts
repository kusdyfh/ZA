import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

/** One stable name per kind of event, so the logs can be searched (or alerted on) by `securityEvent`. */
export type SecurityEventName =
  | 'login.succeeded'
  | 'login.failed'
  /** An attempt turned away because the email is temporarily locked. */
  | 'login.blocked'
  /** This failure was the one that locked the email (an alert email goes out too). */
  | 'account.locked'
  | 'two_factor.challenge_failed'
  | 'two_factor.enabled'
  | 'two_factor.disabled'
  | 'two_factor.reset_by_admin'
  | 'password.changed'
  | 'password.reset_requested'
  | 'password.reset_completed'
  /** Staff created a customer's one-time reset link (sent on WhatsApp). */
  | 'password.reset_link_created'
  | 'permission.denied';

export interface SecurityEventDetails {
  actorType: 'STAFF' | 'CUSTOMER';
  userId?: string | null;
  email?: string | null;
  ipAddress?: string | null;
  reason?: string | null;
  [key: string]: unknown;
}

const WARNING_EVENTS = new Set<SecurityEventName>([
  'login.failed',
  'login.blocked',
  'account.locked',
  'two_factor.challenge_failed',
  'permission.denied',
]);

/**
 * Structured security log lines: failed and successful sign-ins, lockouts,
 * password and two-step-verification changes, and staff permission
 * denials. They go through pino like every other log line (so they show
 * up in Railway's log view), each tagged `securityEvent: <name>`.
 *
 * Never pass a password, token, code or secret in `details`.
 */
@Injectable()
export class SecurityEventLogger {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext('SecurityEvent');
  }

  record(event: SecurityEventName, details: SecurityEventDetails): void {
    const fields = { securityEvent: event, ...details };
    const message = `Security event: ${event}`;
    if (WARNING_EVENTS.has(event)) {
      this.logger.warn(fields, message);
    } else {
      this.logger.info(fields, message);
    }
  }
}

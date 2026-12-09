import { DomainError } from '../../shared/errors/domain-error';

/**
 * Too many failed sign-ins for one email (see LoginLockoutService) — the
 * HTTP layer answers 429. The same for staff and customers, and for
 * emails with and without an account.
 */
export class TooManyLoginAttemptsError extends DomainError {
  readonly code = 'TOO_MANY_LOGIN_ATTEMPTS';

  constructor(readonly retryAfterSeconds: number) {
    const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
    super(
      `Too many failed sign-in attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
    );
  }
}

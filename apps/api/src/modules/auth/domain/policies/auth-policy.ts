/**
 * Every Authentication business rule/constant in one place — ADR 0017.
 * Deliberately pure (no HTTP/JWT-library/Prisma knowledge), same
 * discipline as Identity's PasswordPolicy and every other module's
 * central *Policy.
 */
export class AuthPolicy {
  /** Short-lived — re-verified against a live AdminUser every request. */
  static readonly ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

  /** Per ADR 0017 §1 — long enough to avoid re-login friction, rotated on every use. */
  static readonly REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

  /**
   * A reset link works once and only for this long (shortened from the
   * original 30 minutes by the Dec 2026 security review).
   */
  static readonly PASSWORD_RESET_TOKEN_TTL_MINUTES = 15;

  /** How long the step between "password accepted" and "code entered" may take. */
  static readonly TWO_FACTOR_CHALLENGE_TTL_SECONDS = 5 * 60;

  /**
   * Per-IP request limits (@nestjs/throttler, `ttl` in milliseconds), on
   * top of the global 100 requests a minute. The "5 failed attempts" rule
   * per email is LoginLockoutService's job, not these.
   */
  static readonly LOGIN_RATE_LIMIT = { limit: 5, ttl: 60_000 } as const;
  static readonly REFRESH_RATE_LIMIT = { limit: 30, ttl: 60_000 } as const;
  static readonly PASSWORD_RESET_RATE_LIMIT = {
    limit: 5,
    ttl: 15 * 60_000,
  } as const;
  static readonly TWO_FACTOR_RATE_LIMIT = { limit: 10, ttl: 60_000 } as const;
}

import { DomainError } from '../../../../shared/errors/domain-error';

/**
 * Deliberately the *only* error class for every login-failure reason
 * (unknown email, wrong password, inactive account) — per
 * docs/product/01-AUTHENTICATION.md's anti-enumeration rule ("never
 * reveals which was wrong"). The real reason is recorded internally in
 * `LoginHistory.failureReason`, never surfaced through this message.
 */
export class InvalidCredentialsError extends DomainError {
  readonly code = 'INVALID_CREDENTIALS';
  constructor() {
    super('Email or password is incorrect.');
  }
}

export class InvalidRefreshTokenError extends DomainError {
  readonly code = 'INVALID_REFRESH_TOKEN';
  constructor() {
    super('This session is no longer valid. Please log in again.');
  }
}

/**
 * Per ADR 0017 §2 — a refresh token already marked used was presented
 * again, a strong signal of a stolen/replayed token. The entire token
 * family is revoked before this is thrown.
 */
export class RefreshTokenReusedError extends DomainError {
  readonly code = 'REFRESH_TOKEN_REUSED';
  constructor() {
    super(
      'This session was revoked for security reasons. Please log in again.',
    );
  }
}

/**
 * Covers not-found, expired, and already-used reset tokens under one
 * generic message — same anti-enumeration reasoning as
 * InvalidCredentialsError.
 */
export class InvalidPasswordResetTokenError extends DomainError {
  readonly code = 'INVALID_PASSWORD_RESET_TOKEN';
  constructor() {
    super('This reset link is invalid or has expired.');
  }
}

export class SessionNotFoundError extends DomainError {
  readonly code = 'SESSION_NOT_FOUND';
  constructor(id: string) {
    super(`Session "${id}" was not found.`);
  }
}

/** Two-step verification: the 6-digit code is wrong, expired, or was already used. Answered 400, not 401, so the dashboard doesn't treat it as a dead session. */
export class InvalidTwoFactorCodeError extends DomainError {
  readonly code = 'INVALID_TWO_FACTOR_CODE';

  constructor() {
    super('The verification code is incorrect or has expired.');
  }
}

/** The short-lived token between the password step and the code step is missing, expired or forged — sign in again. */
export class InvalidTwoFactorChallengeError extends DomainError {
  readonly code = 'INVALID_TWO_FACTOR_CHALLENGE';

  constructor() {
    super('This sign-in took too long. Please sign in again.');
  }
}

export class TwoFactorAlreadyEnabledError extends DomainError {
  readonly code = 'TWO_FACTOR_ALREADY_ENABLED';

  constructor() {
    super(
      'Two-step verification is already on. Turn it off first to set it up again.',
    );
  }
}

export class TwoFactorSetupNotStartedError extends DomainError {
  readonly code = 'TWO_FACTOR_SETUP_NOT_STARTED';

  constructor() {
    super('Start the two-step verification setup first.');
  }
}

export class TwoFactorNotEnabledError extends DomainError {
  readonly code = 'TWO_FACTOR_NOT_ENABLED';

  constructor() {
    super('Two-step verification is not on for this account.');
  }
}

/** Turning two-step verification off needs the current password; a wrong one is a 400 here (not 401), so it doesn't end the session. */
export class TwoFactorPasswordRejectedError extends DomainError {
  readonly code = 'TWO_FACTOR_PASSWORD_REJECTED';

  constructor() {
    super('The current password is incorrect.');
  }
}

/** The staff-management reset is for someone else's lost phone; your own needs your password and a code. */
export class OwnTwoFactorResetNotAllowedError extends DomainError {
  readonly code = 'OWN_TWO_FACTOR_RESET_NOT_ALLOWED';

  constructor() {
    super(
      'Turn off your own two-step verification from Settings → Security instead.',
    );
  }
}

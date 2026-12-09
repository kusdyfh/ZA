export const TWO_FACTOR_SERVICE = Symbol('TWO_FACTOR_SERVICE');

export interface TwoFactorSetup {
  /** Base32, for typing into an authenticator app when the QR code can't be scanned. */
  secret: string;
  otpauthUrl: string;
  /** A PNG data URL of the QR code for `otpauthUrl`. */
  qrCodeDataUrl: string;
}

/**
 * Two-step verification for staff sign-in: time-based 6-digit codes
 * (TOTP, RFC 6238 — Google Authenticator, Microsoft Authenticator,
 * 1Password…), the secret's encryption at rest, and the short-lived
 * challenge token that links the password step to the code step.
 */
export interface TwoFactorService {
  createSetup(accountEmail: string): Promise<TwoFactorSetup>;
  /**
   * The 30-second time step the code belongs to (allowing one step of
   * clock drift either way), or null when it matches none. Callers
   * compare the step with the last one used, so a code works only once.
   */
  matchCode(code: string, secret: string, now?: Date): number | null;
  encryptSecret(secret: string): string;
  /** Throws when the stored value can't be decrypted (e.g. the encryption key changed). */
  decryptSecret(stored: string): string;
  signChallenge(adminUserId: string): Promise<string>;
  /** The admin user id inside a valid, unexpired challenge — null for anything else. */
  verifyChallenge(token: string): Promise<string | null>;
}

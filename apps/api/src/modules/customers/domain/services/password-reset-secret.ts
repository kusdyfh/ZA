import { createHash, randomBytes } from 'node:crypto';

/** A reset link's secret: 32 random bytes, URL-safe. */
export function createPasswordResetSecret(): string {
  return randomBytes(32).toString('base64url');
}

/** Only this hash is stored, so a database leak can't be turned into links. */
export function hashPasswordResetSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}

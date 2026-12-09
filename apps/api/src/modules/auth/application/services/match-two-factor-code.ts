import type { AdminUser } from '../../../identity/domain/entities/admin-user.entity';
import type { TwoFactorService } from '../../domain/services/two-factor.service';

/**
 * The time step of a code from the account's authenticator secret — or
 * null when the code is wrong, was already used (its step is not newer
 * than the last accepted one), or the stored secret can't be decrypted.
 */
export function matchUnusedTwoFactorCode(
  twoFactor: TwoFactorService,
  adminUser: AdminUser,
  code: string,
): number | null {
  const stored = adminUser.twoFactorSecret;
  if (!stored) {
    return null;
  }
  let step: number | null;
  try {
    step = twoFactor.matchCode(code, twoFactor.decryptSecret(stored));
  } catch {
    return null;
  }
  const lastUsed = adminUser.twoFactorLastUsedStep;
  if (step === null || (lastUsed !== null && step <= lastUsed)) {
    return null;
  }
  return step;
}

import { randomUUID } from 'node:crypto';
import { AuthPolicy } from '../../domain/policies/auth-policy';
import type { RefreshTokenRepository } from '../../domain/repositories/refresh-token.repository';
import type { TokenService } from '../../domain/services/token.service';

export interface StaffSessionTokens {
  accessToken: string;
  refreshToken: string;
}

/** Starts a new refresh-token family for a staff member who has fully signed in (ADR 0017 §1). */
export async function issueStaffSession(
  tokens: TokenService,
  refreshTokens: RefreshTokenRepository,
  adminUserId: string,
  client: { userAgent: string | null; ipAddress: string | null },
): Promise<StaffSessionTokens> {
  const familyId = randomUUID();
  const jti = randomUUID();
  const accessToken = await tokens.signAccessToken(adminUserId);
  const refreshToken = await tokens.signRefreshToken(
    adminUserId,
    jti,
    familyId,
  );

  await refreshTokens.create({
    jti,
    familyId,
    adminUserId,
    expiresAt: new Date(
      Date.now() + AuthPolicy.REFRESH_TOKEN_TTL_SECONDS * 1000,
    ),
    userAgent: client.userAgent,
    ipAddress: client.ipAddress,
  });

  return { accessToken, refreshToken };
}

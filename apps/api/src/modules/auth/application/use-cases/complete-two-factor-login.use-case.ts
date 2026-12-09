import { Inject, Injectable } from '@nestjs/common';
import type { AdminUser } from '../../../identity/domain/entities/admin-user.entity';
import {
  ADMIN_USER_REPOSITORY,
  type AdminUserRepository,
} from '../../../identity/domain/repositories/admin-user.repository';
import { LoginLockoutService } from '../../../../infrastructure/security/login-lockout.service';
import { SecurityEventLogger } from '../../../../infrastructure/security/security-event-logger';
import {
  InvalidTwoFactorChallengeError,
  InvalidTwoFactorCodeError,
} from '../../domain/errors/auth.errors';
import {
  LOGIN_HISTORY_REPOSITORY,
  type LoginHistoryRepository,
} from '../../domain/repositories/login-history.repository';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from '../../domain/repositories/refresh-token.repository';
import {
  TOKEN_SERVICE,
  type TokenService,
} from '../../domain/services/token.service';
import {
  TWO_FACTOR_SERVICE,
  type TwoFactorService,
} from '../../domain/services/two-factor.service';
import { issueStaffSession } from '../services/issue-staff-session';
import { matchUnusedTwoFactorCode } from '../services/match-two-factor-code';

export interface CompleteTwoFactorLoginInput {
  challengeToken: string;
  code: string;
  userAgent: string | null;
  ipAddress: string | null;
}

export interface CompleteTwoFactorLoginResult {
  accessToken: string;
  refreshToken: string;
  adminUser: AdminUser;
}

/**
 * The second step of a staff sign-in with two-step verification on: the
 * challenge from LoginUseCase plus a 6-digit code. Wrong codes count
 * toward the same per-email lockout as wrong passwords, and each code
 * works once.
 */
@Injectable()
export class CompleteTwoFactorLoginUseCase {
  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
    @Inject(LOGIN_HISTORY_REPOSITORY)
    private readonly loginHistory: LoginHistoryRepository,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
    @Inject(TWO_FACTOR_SERVICE) private readonly twoFactor: TwoFactorService,
    private readonly lockout: LoginLockoutService,
    private readonly securityEvents: SecurityEventLogger,
  ) {}

  async execute(
    input: CompleteTwoFactorLoginInput,
  ): Promise<CompleteTwoFactorLoginResult> {
    const adminUserId = await this.twoFactor.verifyChallenge(
      input.challengeToken,
    );
    const adminUser = adminUserId
      ? await this.adminUsers.findById(adminUserId)
      : null;
    if (!adminUser || !adminUser.isActive || !adminUser.twoFactorEnabled) {
      throw new InvalidTwoFactorChallengeError();
    }

    const email = adminUser.email.toString();
    const attempt = {
      scope: 'STAFF' as const,
      email,
      ipAddress: input.ipAddress,
    };
    const historyBase = {
      adminUserId: adminUser.id,
      emailAttempted: email,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    };
    await this.lockout.assertNotLocked(attempt);

    const step = matchUnusedTwoFactorCode(
      this.twoFactor,
      adminUser,
      input.code,
    );
    if (step === null) {
      await this.loginHistory.record({
        ...historyBase,
        success: false,
        failureReason: 'INVALID_TWO_FACTOR_CODE',
      });
      this.securityEvents.record('two_factor.challenge_failed', {
        actorType: 'STAFF',
        userId: adminUser.id,
        email,
        ipAddress: input.ipAddress,
      });
      const lockError = await this.lockout.recordFailure(attempt);
      throw lockError ?? new InvalidTwoFactorCodeError();
    }

    adminUser.recordTwoFactorUse(step);
    await this.adminUsers.save(adminUser);
    await this.loginHistory.record({
      ...historyBase,
      success: true,
      failureReason: null,
    });
    await this.lockout.recordSuccess(attempt);
    this.securityEvents.record('login.succeeded', {
      actorType: 'STAFF',
      userId: adminUser.id,
      email,
      ipAddress: input.ipAddress,
      twoFactor: true,
    });

    const session = await issueStaffSession(
      this.tokens,
      this.refreshTokens,
      adminUser.id,
      input,
    );
    return { ...session, adminUser };
  }
}

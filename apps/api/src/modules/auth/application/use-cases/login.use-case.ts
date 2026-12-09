import { Inject, Injectable } from '@nestjs/common';
import type { AdminUser } from '../../../identity/domain/entities/admin-user.entity';
import { Email } from '../../../identity/domain/value-objects/email.vo';
import {
  ADMIN_USER_REPOSITORY,
  type AdminUserRepository,
} from '../../../identity/domain/repositories/admin-user.repository';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../../../identity/domain/services/password-hasher';
import { LoginLockoutService } from '../../../../infrastructure/security/login-lockout.service';
import { SecurityEventLogger } from '../../../../infrastructure/security/security-event-logger';
import { InvalidCredentialsError } from '../../domain/errors/auth.errors';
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

export interface LoginInput {
  email: string;
  password: string;
  userAgent: string | null;
  ipAddress: string | null;
}

export type LoginResult =
  | {
      twoFactorRequired: false;
      accessToken: string;
      refreshToken: string;
      adminUser: AdminUser;
    }
  | {
      /** The password was right; CompleteTwoFactorLoginUseCase finishes the sign-in with a code. */
      twoFactorRequired: true;
      challengeToken: string;
    };

/** Checked against when the email has no account, so a wrong email takes as long as a wrong password. */
const TIMING_DUMMY_PASSWORD = 'za-store-timing-dummy-password';

/**
 * ADR 0017 §1/§5. Every outcome — unknown email, wrong password, inactive
 * account, or success — is recorded to LoginHistory; the error never
 * reveals which failure applies (anti-enumeration, per
 * docs/product/01-AUTHENTICATION.md).
 *
 * Security review (Dec 2026):
 * - 5 failures for one email within 15 minutes lock it for 15 minutes
 *   (LoginLockoutService), checked before the password, and the admin
 *   address gets an alert email;
 * - an unknown or inactive email still costs one password-hash check, so
 *   response times don't reveal which emails have accounts;
 * - with two-step verification on, a correct password returns a
 *   short-lived challenge instead of tokens.
 */
@Injectable()
export class LoginUseCase {
  private dummyHash: Promise<string> | null = null;

  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
    @Inject(PASSWORD_HASHER) private readonly passwordHasher: PasswordHasher,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
    @Inject(LOGIN_HISTORY_REPOSITORY)
    private readonly loginHistory: LoginHistoryRepository,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
    private readonly lockout: LoginLockoutService,
    private readonly securityEvents: SecurityEventLogger,
    @Inject(TWO_FACTOR_SERVICE) private readonly twoFactor: TwoFactorService,
  ) {}

  async execute(input: LoginInput): Promise<LoginResult> {
    const attempt = {
      scope: 'STAFF' as const,
      email: input.email,
      ipAddress: input.ipAddress,
    };
    const historyBase = {
      emailAttempted: input.email,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    };

    try {
      await this.lockout.assertNotLocked(attempt);
    } catch (error) {
      await this.loginHistory.record({
        ...historyBase,
        adminUserId: null,
        success: false,
        failureReason: 'ACCOUNT_LOCKED',
      });
      throw error;
    }

    let adminUser: AdminUser | null = null;
    let failureReason: string | null = null;

    try {
      const email = Email.create(input.email);
      adminUser = await this.adminUsers.findByEmail(email);
    } catch {
      failureReason = 'INVALID_EMAIL_FORMAT';
    }

    const passwordMatches = await this.passwordHasher.verify(
      input.password,
      adminUser?.isActive ? adminUser.passwordHash : await this.getDummyHash(),
    );
    if (!failureReason) {
      if (!adminUser) {
        failureReason = 'UNKNOWN_EMAIL';
      } else if (!adminUser.isActive) {
        failureReason = 'ACCOUNT_INACTIVE';
      } else if (!passwordMatches) {
        failureReason = 'INVALID_PASSWORD';
      }
    }

    if (failureReason !== null || !adminUser) {
      await this.loginHistory.record({
        ...historyBase,
        adminUserId: adminUser?.id ?? null,
        success: false,
        failureReason,
      });
      this.securityEvents.record('login.failed', {
        actorType: 'STAFF',
        userId: adminUser?.id ?? null,
        email: input.email,
        ipAddress: input.ipAddress,
        reason: failureReason,
      });
      const lockError = await this.lockout.recordFailure(attempt);
      throw lockError ?? new InvalidCredentialsError();
    }

    if (adminUser.twoFactorEnabled) {
      // The sign-in (and its LoginHistory row) completes at the code step;
      // the failure count is cleared there too, not here, so a known
      // password can't be used to reset the count between code guesses.
      return {
        twoFactorRequired: true,
        challengeToken: await this.twoFactor.signChallenge(adminUser.id),
      };
    }

    await this.loginHistory.record({
      ...historyBase,
      adminUserId: adminUser.id,
      success: true,
      failureReason: null,
    });
    await this.lockout.recordSuccess(attempt);
    this.securityEvents.record('login.succeeded', {
      actorType: 'STAFF',
      userId: adminUser.id,
      email: input.email,
      ipAddress: input.ipAddress,
    });

    const session = await issueStaffSession(
      this.tokens,
      this.refreshTokens,
      adminUser.id,
      input,
    );
    return { twoFactorRequired: false, ...session, adminUser };
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.passwordHasher.hash(TIMING_DUMMY_PASSWORD);
    return this.dummyHash;
  }
}

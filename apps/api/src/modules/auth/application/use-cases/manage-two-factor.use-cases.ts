import { Inject, Injectable } from '@nestjs/common';
import type { ActorRef } from '@za/types';
import type { AdminUser } from '../../../identity/domain/entities/admin-user.entity';
import { AdminUserNotFoundError } from '../../../identity/domain/errors/identity.errors';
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
import {
  InvalidTwoFactorCodeError,
  OwnTwoFactorResetNotAllowedError,
  TwoFactorAlreadyEnabledError,
  TwoFactorNotEnabledError,
  TwoFactorPasswordRejectedError,
  TwoFactorSetupNotStartedError,
} from '../../domain/errors/auth.errors';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from '../../domain/repositories/refresh-token.repository';
import {
  TWO_FACTOR_SERVICE,
  type TwoFactorService,
  type TwoFactorSetup,
} from '../../domain/services/two-factor.service';
import { matchUnusedTwoFactorCode } from '../services/match-two-factor-code';

async function loadAdminUser(
  adminUsers: AdminUserRepository,
  id: string,
): Promise<AdminUser> {
  const adminUser = await adminUsers.findById(id);
  if (!adminUser) {
    throw new AdminUserNotFoundError(id);
  }
  return adminUser;
}

export interface TwoFactorStatus {
  enabled: boolean;
  enabledAt: Date | null;
}

/** Whether the signed-in staff member has two-step verification on. */
@Injectable()
export class GetTwoFactorStatusUseCase {
  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
  ) {}

  async execute(input: { adminUserId: string }): Promise<TwoFactorStatus> {
    const adminUser = await loadAdminUser(this.adminUsers, input.adminUserId);
    return {
      enabled: adminUser.twoFactorEnabled,
      enabledAt: adminUser.twoFactorEnabledAt,
    };
  }
}

/**
 * Step 1 of turning two-step verification on: a new secret (stored
 * encrypted, not yet enforced) and the QR code to scan. Starting again
 * replaces an unfinished setup.
 */
@Injectable()
export class StartTwoFactorSetupUseCase {
  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
    @Inject(TWO_FACTOR_SERVICE) private readonly twoFactor: TwoFactorService,
  ) {}

  async execute(input: { adminUserId: string }): Promise<TwoFactorSetup> {
    const adminUser = await loadAdminUser(this.adminUsers, input.adminUserId);
    if (adminUser.twoFactorEnabled) {
      throw new TwoFactorAlreadyEnabledError();
    }
    const setup = await this.twoFactor.createSetup(adminUser.email.toString());
    adminUser.startTwoFactorSetup(this.twoFactor.encryptSecret(setup.secret));
    await this.adminUsers.save(adminUser);
    return setup;
  }
}

/** Step 2: a code from the authenticator app proves it was set up right, and from then on sign-in asks for one. */
@Injectable()
export class EnableTwoFactorUseCase {
  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
    @Inject(TWO_FACTOR_SERVICE) private readonly twoFactor: TwoFactorService,
    private readonly securityEvents: SecurityEventLogger,
  ) {}

  async execute(input: {
    adminUserId: string;
    code: string;
    ipAddress: string | null;
  }): Promise<void> {
    const adminUser = await loadAdminUser(this.adminUsers, input.adminUserId);
    if (adminUser.twoFactorEnabled) {
      throw new TwoFactorAlreadyEnabledError();
    }
    if (!adminUser.twoFactorSecret) {
      throw new TwoFactorSetupNotStartedError();
    }
    const step = matchUnusedTwoFactorCode(
      this.twoFactor,
      adminUser,
      input.code,
    );
    if (step === null) {
      throw new InvalidTwoFactorCodeError();
    }
    adminUser.enableTwoFactor(step);
    await this.adminUsers.save(adminUser);
    this.securityEvents.record('two_factor.enabled', {
      actorType: 'STAFF',
      userId: adminUser.id,
      email: adminUser.email.toString(),
      ipAddress: input.ipAddress,
    });
  }
}

/**
 * Turning it off needs both the current password and a current code, so
 * a session left open on someone else's screen isn't enough. Wrong
 * answers count toward the sign-in lockout for the account's email.
 */
@Injectable()
export class DisableTwoFactorUseCase {
  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
    @Inject(PASSWORD_HASHER) private readonly passwordHasher: PasswordHasher,
    @Inject(TWO_FACTOR_SERVICE) private readonly twoFactor: TwoFactorService,
    private readonly lockout: LoginLockoutService,
    private readonly securityEvents: SecurityEventLogger,
  ) {}

  async execute(input: {
    adminUserId: string;
    password: string;
    code: string;
    ipAddress: string | null;
  }): Promise<void> {
    const adminUser = await loadAdminUser(this.adminUsers, input.adminUserId);
    if (!adminUser.twoFactorEnabled) {
      throw new TwoFactorNotEnabledError();
    }
    const email = adminUser.email.toString();
    const attempt = {
      scope: 'STAFF' as const,
      email,
      ipAddress: input.ipAddress,
    };
    await this.lockout.assertNotLocked(attempt);

    const passwordMatches = await this.passwordHasher.verify(
      input.password,
      adminUser.passwordHash,
    );
    const step = passwordMatches
      ? matchUnusedTwoFactorCode(this.twoFactor, adminUser, input.code)
      : null;
    if (!passwordMatches || step === null) {
      const lockError = await this.lockout.recordFailure(attempt);
      if (lockError) {
        throw lockError;
      }
      throw passwordMatches
        ? new InvalidTwoFactorCodeError()
        : new TwoFactorPasswordRejectedError();
    }

    adminUser.disableTwoFactor();
    await this.adminUsers.save(adminUser);
    this.securityEvents.record('two_factor.disabled', {
      actorType: 'STAFF',
      userId: adminUser.id,
      email,
      ipAddress: input.ipAddress,
    });
  }
}

/**
 * For a staff member who lost their phone: someone with `users.manage`
 * turns their two-step verification off (and signs them out everywhere),
 * so they can sign in with their password and set it up again. Not for
 * your own account — that needs your password and a code (above).
 */
@Injectable()
export class ResetStaffTwoFactorUseCase {
  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly securityEvents: SecurityEventLogger,
  ) {}

  async execute(input: {
    adminUserId: string;
    actor: ActorRef;
    ipAddress: string | null;
  }): Promise<void> {
    if (input.actor.actorId === input.adminUserId) {
      throw new OwnTwoFactorResetNotAllowedError();
    }
    const adminUser = await loadAdminUser(this.adminUsers, input.adminUserId);
    if (!adminUser.twoFactorEnabled && !adminUser.twoFactorSecret) {
      return;
    }
    adminUser.disableTwoFactor();
    await this.adminUsers.save(adminUser);
    await this.refreshTokens.revokeAllForAdminUser(adminUser.id);
    this.securityEvents.record('two_factor.reset_by_admin', {
      actorType: 'STAFF',
      userId: adminUser.id,
      email: adminUser.email.toString(),
      ipAddress: input.ipAddress,
      resetBy: input.actor.actorId,
    });
  }
}

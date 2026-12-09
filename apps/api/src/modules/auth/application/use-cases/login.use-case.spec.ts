import { ActorType } from '@za/types';
import { LoginUseCase } from './login.use-case';
import type { AdminUserRepository } from '../../../identity/domain/repositories/admin-user.repository';
import type { PasswordHasher } from '../../../identity/domain/services/password-hasher';
import { AdminUser } from '../../../identity/domain/entities/admin-user.entity';
import { Email } from '../../../identity/domain/value-objects/email.vo';
import type { RefreshTokenRepository } from '../../domain/repositories/refresh-token.repository';
import type { LoginHistoryRepository } from '../../domain/repositories/login-history.repository';
import type { TokenService } from '../../domain/services/token.service';
import type { TwoFactorService } from '../../domain/services/two-factor.service';
import { InvalidCredentialsError } from '../../domain/errors/auth.errors';
import type { LoginLockoutService } from '../../../../infrastructure/security/login-lockout.service';
import type { SecurityEventLogger } from '../../../../infrastructure/security/security-event-logger';
import { TooManyLoginAttemptsError } from '../../../../infrastructure/security/too-many-login-attempts.error';

function buildUser(isActive = true, twoFactorEnabled = false): AdminUser {
  return AdminUser.reconstitute({
    id: 'user-1',
    name: 'Jane Doe',
    email: Email.create('jane@example.com'),
    passwordHash: 'hashed',
    roleId: 'role-1',
    isActive,
    deactivatedAt: null,
    twoFactorSecret: twoFactorEnabled ? 'v1:encrypted' : null,
    twoFactorEnabledAt: twoFactorEnabled ? new Date() : null,
    createdByActorId: null,
    createdByActorType: ActorType.SYSTEM,
    updatedByActorId: null,
    updatedByActorType: ActorType.SYSTEM,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

describe('LoginUseCase', () => {
  let adminUsers: jest.Mocked<AdminUserRepository>;
  let passwordHasher: jest.Mocked<PasswordHasher>;
  let refreshTokens: jest.Mocked<RefreshTokenRepository>;
  let loginHistory: jest.Mocked<LoginHistoryRepository>;
  let tokens: jest.Mocked<TokenService>;
  let lockout: jest.Mocked<
    Pick<
      LoginLockoutService,
      'assertNotLocked' | 'recordFailure' | 'recordSuccess'
    >
  >;
  let securityEvents: jest.Mocked<Pick<SecurityEventLogger, 'record'>>;
  let twoFactor: jest.Mocked<Pick<TwoFactorService, 'signChallenge'>>;
  let useCase: LoginUseCase;

  const input = {
    email: 'jane@example.com',
    password: 'correct-password',
    userAgent: 'jest',
    ipAddress: '127.0.0.1',
  };

  beforeEach(() => {
    adminUsers = {
      create: jest.fn(),
      findById: jest.fn(),
      findByEmail: jest.fn(),
      save: jest.fn(),
      countActiveByRoleId: jest.fn(),
      list: jest.fn(),
    };
    passwordHasher = {
      hash: jest.fn().mockResolvedValue('dummy-hash'),
      verify: jest.fn(),
    };
    refreshTokens = {
      create: jest.fn(),
      findByJti: jest.fn(),
      save: jest.fn(),
      listActiveByAdminUserId: jest.fn(),
      revokeFamily: jest.fn(),
      revokeAllForAdminUser: jest.fn(),
    };
    loginHistory = { record: jest.fn(), listByAdminUserId: jest.fn() };
    tokens = {
      signAccessToken: jest.fn(),
      signRefreshToken: jest.fn(),
      verifyAccessToken: jest.fn(),
      verifyRefreshToken: jest.fn(),
    };
    lockout = {
      assertNotLocked: jest.fn().mockResolvedValue(undefined),
      recordFailure: jest.fn().mockResolvedValue(null),
      recordSuccess: jest.fn().mockResolvedValue(undefined),
    };
    securityEvents = { record: jest.fn() };
    twoFactor = {
      signChallenge: jest.fn().mockResolvedValue('challenge-token'),
    };
    useCase = new LoginUseCase(
      adminUsers,
      passwordHasher,
      refreshTokens,
      loginHistory,
      tokens,
      lockout as unknown as LoginLockoutService,
      securityEvents as unknown as SecurityEventLogger,
      twoFactor as unknown as TwoFactorService,
    );
  });

  it('logs in successfully, issues tokens, and records a successful attempt', async () => {
    adminUsers.findByEmail.mockResolvedValue(buildUser());
    passwordHasher.verify.mockResolvedValue(true);
    tokens.signAccessToken.mockResolvedValue('access-token');
    tokens.signRefreshToken.mockResolvedValue('refresh-token');

    const result = await useCase.execute(input);
    if (result.twoFactorRequired) {
      throw new Error('expected tokens, not a two-step challenge');
    }

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
    expect(result.adminUser.id).toBe('user-1');
    expect(refreshTokens.create).toHaveBeenCalledWith(
      expect.objectContaining({ adminUserId: 'user-1' }),
    );
    expect(loginHistory.record).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, adminUserId: 'user-1' }),
    );
    expect(lockout.recordSuccess).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'STAFF', email: 'jane@example.com' }),
    );
    expect(securityEvents.record).toHaveBeenCalledWith(
      'login.succeeded',
      expect.anything(),
    );
  });

  it('rejects an unknown email without revealing that to the caller', async () => {
    adminUsers.findByEmail.mockResolvedValue(null);

    await expect(useCase.execute(input)).rejects.toThrow(
      InvalidCredentialsError,
    );
    expect(loginHistory.record).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        adminUserId: null,
        failureReason: 'UNKNOWN_EMAIL',
      }),
    );
    expect(refreshTokens.create).not.toHaveBeenCalled();
    // Still checks a password hash, so an unknown email answers as slowly as a wrong password.
    expect(passwordHasher.verify).toHaveBeenCalledWith(
      'correct-password',
      'dummy-hash',
    );
  });

  it('rejects a wrong password with the same generic error', async () => {
    adminUsers.findByEmail.mockResolvedValue(buildUser());
    passwordHasher.verify.mockResolvedValue(false);

    await expect(useCase.execute(input)).rejects.toThrow(
      InvalidCredentialsError,
    );
    expect(loginHistory.record).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        failureReason: 'INVALID_PASSWORD',
      }),
    );
  });

  it('rejects an inactive account with the same generic error', async () => {
    adminUsers.findByEmail.mockResolvedValue(buildUser(false));

    await expect(useCase.execute(input)).rejects.toThrow(
      InvalidCredentialsError,
    );
    expect(loginHistory.record).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        failureReason: 'ACCOUNT_INACTIVE',
      }),
    );
    expect(passwordHasher.verify).toHaveBeenCalledWith(
      'correct-password',
      'dummy-hash',
    );
  });

  it('counts a failed attempt toward the lockout and logs it', async () => {
    adminUsers.findByEmail.mockResolvedValue(buildUser());
    passwordHasher.verify.mockResolvedValue(false);

    await expect(useCase.execute(input)).rejects.toThrow(
      InvalidCredentialsError,
    );
    expect(lockout.recordFailure).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: 'STAFF',
        email: 'jane@example.com',
        ipAddress: '127.0.0.1',
      }),
    );
    expect(securityEvents.record).toHaveBeenCalledWith(
      'login.failed',
      expect.objectContaining({ reason: 'INVALID_PASSWORD' }),
    );
  });

  it('answers with the lockout error when this failure locks the email', async () => {
    adminUsers.findByEmail.mockResolvedValue(buildUser());
    passwordHasher.verify.mockResolvedValue(false);
    lockout.recordFailure.mockResolvedValue(new TooManyLoginAttemptsError(900));

    await expect(useCase.execute(input)).rejects.toThrow(
      TooManyLoginAttemptsError,
    );
  });

  it('refuses a locked email before checking the password, and records why', async () => {
    lockout.assertNotLocked.mockRejectedValue(
      new TooManyLoginAttemptsError(600),
    );

    await expect(useCase.execute(input)).rejects.toThrow(
      TooManyLoginAttemptsError,
    );
    expect(passwordHasher.verify).not.toHaveBeenCalled();
    expect(loginHistory.record).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        failureReason: 'ACCOUNT_LOCKED',
      }),
    );
  });

  it('returns a challenge instead of tokens when two-step verification is on', async () => {
    adminUsers.findByEmail.mockResolvedValue(buildUser(true, true));
    passwordHasher.verify.mockResolvedValue(true);

    const result = await useCase.execute(input);

    expect(result).toEqual({
      twoFactorRequired: true,
      challengeToken: 'challenge-token',
    });
    expect(refreshTokens.create).not.toHaveBeenCalled();
    expect(tokens.signAccessToken).not.toHaveBeenCalled();
    // The count is only cleared once the code checks out.
    expect(lockout.recordSuccess).not.toHaveBeenCalled();
  });
});

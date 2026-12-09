import { ActorType } from '@za/types';
import { AdminUser } from '../../../identity/domain/entities/admin-user.entity';
import { Email } from '../../../identity/domain/value-objects/email.vo';
import type { AdminUserRepository } from '../../../identity/domain/repositories/admin-user.repository';
import type { PasswordHasher } from '../../../identity/domain/services/password-hasher';
import type { LoginLockoutService } from '../../../../infrastructure/security/login-lockout.service';
import type { SecurityEventLogger } from '../../../../infrastructure/security/security-event-logger';
import { TooManyLoginAttemptsError } from '../../../../infrastructure/security/too-many-login-attempts.error';
import type { LoginHistoryRepository } from '../../domain/repositories/login-history.repository';
import type { RefreshTokenRepository } from '../../domain/repositories/refresh-token.repository';
import type { TokenService } from '../../domain/services/token.service';
import type { TwoFactorService } from '../../domain/services/two-factor.service';
import {
  InvalidTwoFactorChallengeError,
  InvalidTwoFactorCodeError,
  OwnTwoFactorResetNotAllowedError,
  TwoFactorAlreadyEnabledError,
  TwoFactorPasswordRejectedError,
} from '../../domain/errors/auth.errors';
import { CompleteTwoFactorLoginUseCase } from './complete-two-factor-login.use-case';
import {
  DisableTwoFactorUseCase,
  EnableTwoFactorUseCase,
  ResetStaffTwoFactorUseCase,
  StartTwoFactorSetupUseCase,
} from './manage-two-factor.use-cases';

const CURRENT_STEP = 1000;

function buildUser(
  overrides: {
    enabled?: boolean;
    secret?: string | null;
    lastUsedStep?: number | null;
  } = {},
): AdminUser {
  return AdminUser.reconstitute({
    id: 'user-1',
    name: 'Jane Doe',
    email: Email.create('jane@example.com'),
    passwordHash: 'hashed',
    roleId: 'role-1',
    isActive: true,
    deactivatedAt: null,
    twoFactorSecret:
      overrides.secret === undefined ? 'v1:encrypted' : overrides.secret,
    twoFactorEnabledAt: overrides.enabled === false ? null : new Date(),
    twoFactorLastUsedStep: overrides.lastUsedStep ?? null,
    createdByActorId: null,
    createdByActorType: ActorType.SYSTEM,
    updatedByActorId: null,
    updatedByActorType: ActorType.SYSTEM,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

describe('Two-step verification use cases', () => {
  let adminUsers: jest.Mocked<AdminUserRepository>;
  let refreshTokens: jest.Mocked<RefreshTokenRepository>;
  let loginHistory: jest.Mocked<LoginHistoryRepository>;
  let tokens: jest.Mocked<TokenService>;
  let twoFactor: jest.Mocked<TwoFactorService>;
  let passwordHasher: jest.Mocked<PasswordHasher>;
  let lockout: jest.Mocked<
    Pick<
      LoginLockoutService,
      'assertNotLocked' | 'recordFailure' | 'recordSuccess'
    >
  >;
  let securityEvents: jest.Mocked<Pick<SecurityEventLogger, 'record'>>;

  beforeEach(() => {
    adminUsers = {
      create: jest.fn(),
      findById: jest.fn(),
      findByEmail: jest.fn(),
      save: jest.fn(),
      countActiveByRoleId: jest.fn(),
      list: jest.fn(),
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
      signAccessToken: jest.fn().mockResolvedValue('access-token'),
      signRefreshToken: jest.fn().mockResolvedValue('refresh-token'),
      verifyAccessToken: jest.fn(),
      verifyRefreshToken: jest.fn(),
    };
    twoFactor = {
      createSetup: jest
        .fn()
        .mockResolvedValue({
          secret: 'SECRET',
          otpauthUrl: 'otpauth://x',
          qrCodeDataUrl: 'data:x',
        }),
      matchCode: jest
        .fn()
        .mockImplementation((code: string) =>
          code === '123456' ? CURRENT_STEP : null,
        ),
      encryptSecret: jest.fn().mockReturnValue('v1:encrypted-new'),
      decryptSecret: jest.fn().mockReturnValue('SECRET'),
      signChallenge: jest.fn(),
      verifyChallenge: jest.fn().mockResolvedValue('user-1'),
    };
    passwordHasher = {
      hash: jest.fn(),
      verify: jest.fn().mockResolvedValue(true),
    };
    lockout = {
      assertNotLocked: jest.fn().mockResolvedValue(undefined),
      recordFailure: jest.fn().mockResolvedValue(null),
      recordSuccess: jest.fn().mockResolvedValue(undefined),
    };
    securityEvents = { record: jest.fn() };
  });

  describe('CompleteTwoFactorLoginUseCase', () => {
    const input = {
      challengeToken: 'challenge',
      code: '123456',
      userAgent: 'jest',
      ipAddress: '127.0.0.1',
    };
    const build = () =>
      new CompleteTwoFactorLoginUseCase(
        adminUsers,
        refreshTokens,
        loginHistory,
        tokens,
        twoFactor,
        lockout as unknown as LoginLockoutService,
        securityEvents as unknown as SecurityEventLogger,
      );

    it('signs in with a valid code, remembers its step, and clears the failure count', async () => {
      adminUsers.findById.mockResolvedValue(buildUser());

      const result = await build().execute(input);

      expect(result.accessToken).toBe('access-token');
      expect(adminUsers.save).toHaveBeenCalledWith(
        expect.objectContaining({ twoFactorLastUsedStep: CURRENT_STEP }),
      );
      expect(loginHistory.record).toHaveBeenCalledWith(
        expect.objectContaining({ success: true }),
      );
      expect(lockout.recordSuccess).toHaveBeenCalled();
    });

    it('refuses a code that was already used', async () => {
      adminUsers.findById.mockResolvedValue(
        buildUser({ lastUsedStep: CURRENT_STEP }),
      );

      await expect(build().execute(input)).rejects.toThrow(
        InvalidTwoFactorCodeError,
      );
      expect(tokens.signAccessToken).not.toHaveBeenCalled();
    });

    it('counts a wrong code toward the lockout and records it', async () => {
      adminUsers.findById.mockResolvedValue(buildUser());

      await expect(
        build().execute({ ...input, code: '000000' }),
      ).rejects.toThrow(InvalidTwoFactorCodeError);
      expect(lockout.recordFailure).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'jane@example.com' }),
      );
      expect(loginHistory.record).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          failureReason: 'INVALID_TWO_FACTOR_CODE',
        }),
      );
    });

    it('answers with the lockout error when the wrong code locks the email', async () => {
      adminUsers.findById.mockResolvedValue(buildUser());
      lockout.recordFailure.mockResolvedValue(
        new TooManyLoginAttemptsError(900),
      );

      await expect(
        build().execute({ ...input, code: '000000' }),
      ).rejects.toThrow(TooManyLoginAttemptsError);
    });

    it('refuses an invalid or expired challenge', async () => {
      twoFactor.verifyChallenge.mockResolvedValue(null);

      await expect(build().execute(input)).rejects.toThrow(
        InvalidTwoFactorChallengeError,
      );
    });

    it('treats a secret that no longer decrypts as a wrong code', async () => {
      adminUsers.findById.mockResolvedValue(buildUser());
      twoFactor.decryptSecret.mockImplementation(() => {
        throw new Error('bad key');
      });

      await expect(build().execute(input)).rejects.toThrow(
        InvalidTwoFactorCodeError,
      );
    });
  });

  describe('setup and enable', () => {
    it('stores an encrypted secret that is not enforced yet', async () => {
      const user = buildUser({ enabled: false, secret: null });
      adminUsers.findById.mockResolvedValue(user);

      const setup = await new StartTwoFactorSetupUseCase(
        adminUsers,
        twoFactor,
      ).execute({ adminUserId: 'user-1' });

      expect(setup.secret).toBe('SECRET');
      expect(user.twoFactorSecret).toBe('v1:encrypted-new');
      expect(user.twoFactorEnabled).toBe(false);
    });

    it('will not start over while it is on', async () => {
      adminUsers.findById.mockResolvedValue(buildUser());

      await expect(
        new StartTwoFactorSetupUseCase(adminUsers, twoFactor).execute({
          adminUserId: 'user-1',
        }),
      ).rejects.toThrow(TwoFactorAlreadyEnabledError);
    });

    it('turns it on only with a correct code', async () => {
      const user = buildUser({ enabled: false });
      adminUsers.findById.mockResolvedValue(user);
      const enable = new EnableTwoFactorUseCase(
        adminUsers,
        twoFactor,
        securityEvents as unknown as SecurityEventLogger,
      );

      await expect(
        enable.execute({
          adminUserId: 'user-1',
          code: '000000',
          ipAddress: null,
        }),
      ).rejects.toThrow(InvalidTwoFactorCodeError);
      expect(user.twoFactorEnabled).toBe(false);

      await enable.execute({
        adminUserId: 'user-1',
        code: '123456',
        ipAddress: null,
      });
      expect(user.twoFactorEnabled).toBe(true);
      expect(securityEvents.record).toHaveBeenCalledWith(
        'two_factor.enabled',
        expect.anything(),
      );
    });
  });

  describe('DisableTwoFactorUseCase', () => {
    const build = () =>
      new DisableTwoFactorUseCase(
        adminUsers,
        passwordHasher,
        twoFactor,
        lockout as unknown as LoginLockoutService,
        securityEvents as unknown as SecurityEventLogger,
      );

    it('needs the right password and a fresh code', async () => {
      const user = buildUser();
      adminUsers.findById.mockResolvedValue(user);

      await build().execute({
        adminUserId: 'user-1',
        password: 'pw',
        code: '123456',
        ipAddress: null,
      });

      expect(user.twoFactorEnabled).toBe(false);
      expect(user.twoFactorSecret).toBeNull();
    });

    it('refuses a wrong password, counting it toward the lockout', async () => {
      const user = buildUser();
      adminUsers.findById.mockResolvedValue(user);
      passwordHasher.verify.mockResolvedValue(false);

      await expect(
        build().execute({
          adminUserId: 'user-1',
          password: 'wrong',
          code: '123456',
          ipAddress: null,
        }),
      ).rejects.toThrow(TwoFactorPasswordRejectedError);
      expect(lockout.recordFailure).toHaveBeenCalled();
      expect(user.twoFactorEnabled).toBe(true);
    });
  });

  describe('ResetStaffTwoFactorUseCase', () => {
    const build = () =>
      new ResetStaffTwoFactorUseCase(
        adminUsers,
        refreshTokens,
        securityEvents as unknown as SecurityEventLogger,
      );

    it("turns off another staff member's two-step verification and signs them out", async () => {
      const user = buildUser();
      adminUsers.findById.mockResolvedValue(user);

      await build().execute({
        adminUserId: 'user-1',
        actor: { actorId: 'admin-2', actorType: ActorType.ADMIN },
        ipAddress: null,
      });

      expect(user.twoFactorEnabled).toBe(false);
      expect(refreshTokens.revokeAllForAdminUser).toHaveBeenCalledWith(
        'user-1',
      );
    });

    it('is not for your own account', async () => {
      await expect(
        build().execute({
          adminUserId: 'user-1',
          actor: { actorId: 'user-1', actorType: ActorType.ADMIN },
          ipAddress: null,
        }),
      ).rejects.toThrow(OwnTwoFactorResetNotAllowedError);
    });
  });
});

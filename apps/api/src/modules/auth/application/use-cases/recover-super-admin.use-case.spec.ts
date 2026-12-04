import { ActorType } from '@za/types';
import { RecoverSuperAdminUseCase } from './recover-super-admin.use-case';
import type { AdminUserRepository } from '../../../identity/domain/repositories/admin-user.repository';
import type { RoleRepository } from '../../../identity/domain/repositories/role.repository';
import type { PasswordHasher } from '../../../identity/domain/services/password-hasher';
import type { RefreshTokenRepository } from '../../domain/repositories/refresh-token.repository';
import { AdminUser } from '../../../identity/domain/entities/admin-user.entity';
import { Email } from '../../../identity/domain/value-objects/email.vo';
import { RoleNotFoundError, WeakPasswordError } from '../../../identity/domain/errors/identity.errors';

function buildUser(overrides: Partial<{ isActive: boolean; roleId: string }> = {}): AdminUser {
  return AdminUser.reconstitute({
    id: 'user-1',
    name: 'Owner',
    email: Email.create('owner@example.com'),
    passwordHash: 'old-hash',
    roleId: overrides.roleId ?? 'role-super',
    isActive: overrides.isActive ?? true,
    deactivatedAt: overrides.isActive === false ? new Date() : null,
    createdByActorId: null,
    createdByActorType: ActorType.SYSTEM,
    updatedByActorId: null,
    updatedByActorType: ActorType.SYSTEM,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

describe('RecoverSuperAdminUseCase', () => {
  let adminUsers: jest.Mocked<AdminUserRepository>;
  let roles: jest.Mocked<RoleRepository>;
  let passwordHasher: jest.Mocked<PasswordHasher>;
  let refreshTokens: jest.Mocked<RefreshTokenRepository>;
  let useCase: RecoverSuperAdminUseCase;

  const input = { email: 'owner@example.com', password: 'a-brand-new-password' };

  beforeEach(() => {
    adminUsers = {
      create: jest.fn(),
      findById: jest.fn(),
      findByEmail: jest.fn().mockResolvedValue(null),
      save: jest.fn(),
      countActiveByRoleId: jest.fn(),
      list: jest.fn(),
    };
    roles = {
      findById: jest.fn(),
      findByKey: jest.fn().mockResolvedValue({ id: 'role-super' }),
      list: jest.fn(),
      findWithPermissions: jest.fn(),
    };
    passwordHasher = { hash: jest.fn().mockResolvedValue('new-hash'), verify: jest.fn() };
    refreshTokens = {
      revokeAllForAdminUser: jest.fn(),
    } as unknown as jest.Mocked<RefreshTokenRepository>;
    useCase = new RecoverSuperAdminUseCase(adminUsers, roles, passwordHasher, refreshTokens);
  });

  it('gives an existing account the new password and signs out its sessions', async () => {
    const user = buildUser();
    adminUsers.findByEmail.mockResolvedValue(user);

    await expect(useCase.execute(input)).resolves.toBe('password-reset');

    expect(user.passwordHash).toBe('new-hash');
    expect(adminUsers.save).toHaveBeenCalledWith(user);
    expect(refreshTokens.revokeAllForAdminUser).toHaveBeenCalledWith('user-1');
    expect(adminUsers.create).not.toHaveBeenCalled();
  });

  it('re-activates a deactivated account and makes it Super Admin', async () => {
    const user = buildUser({ isActive: false, roleId: 'role-sales' });
    adminUsers.findByEmail.mockResolvedValue(user);

    await useCase.execute(input);

    expect(user.isActive).toBe(true);
    expect(user.roleId).toBe('role-super');
  });

  it('creates a Super Admin when no account has the email', async () => {
    await expect(useCase.execute(input)).resolves.toBe('created');

    expect(adminUsers.create).toHaveBeenCalledWith(
      expect.objectContaining({ passwordHash: 'new-hash', roleId: 'role-super', name: 'Super Admin' }),
    );
    expect(refreshTokens.revokeAllForAdminUser).not.toHaveBeenCalled();
  });

  it('refuses a short password without touching any account', async () => {
    await expect(useCase.execute({ ...input, password: 'short' })).rejects.toThrow(WeakPasswordError);
    expect(adminUsers.save).not.toHaveBeenCalled();
    expect(adminUsers.create).not.toHaveBeenCalled();
  });

  it('fails clearly when the Super Admin role has not been seeded', async () => {
    roles.findByKey.mockResolvedValue(null);
    await expect(useCase.execute(input)).rejects.toThrow(RoleNotFoundError);
  });
});

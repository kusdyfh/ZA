import type { ConfigService } from '@nestjs/config';
import { SuperAdminRecoveryOnStartup } from './super-admin-recovery.on-startup';
import type { RecoverSuperAdminUseCase } from '../../application/use-cases/recover-super-admin.use-case';

function configWith(recovery: { enabled: boolean; email: string; password: string }): ConfigService {
  return { getOrThrow: () => ({ superAdminRecovery: recovery }) } as unknown as ConfigService;
}

describe('SuperAdminRecoveryOnStartup', () => {
  let recover: { execute: jest.Mock };

  beforeEach(() => {
    recover = { execute: jest.fn().mockResolvedValue('password-reset') };
  });

  const run = (recovery: { enabled: boolean; email: string; password: string }) =>
    new SuperAdminRecoveryOnStartup(
      configWith(recovery),
      recover as unknown as RecoverSuperAdminUseCase,
    ).onApplicationBootstrap();

  it('does nothing unless ADMIN_PASSWORD_RESET is on', async () => {
    await run({ enabled: false, email: 'owner@example.com', password: 'a-brand-new-password' });
    expect(recover.execute).not.toHaveBeenCalled();
  });

  it('does nothing when the email or password is missing', async () => {
    await run({ enabled: true, email: '', password: 'a-brand-new-password' });
    await run({ enabled: true, email: 'owner@example.com', password: '' });
    expect(recover.execute).not.toHaveBeenCalled();
  });

  it('resets the Super Admin with the configured email and password', async () => {
    await run({ enabled: true, email: 'owner@example.com', password: 'a-brand-new-password' });
    expect(recover.execute).toHaveBeenCalledWith({
      email: 'owner@example.com',
      password: 'a-brand-new-password',
    });
  });

  it('never stops the API from starting when recovery fails', async () => {
    recover.execute.mockRejectedValue(new Error('Password must be at least 10 characters long.'));
    await expect(
      run({ enabled: true, email: 'owner@example.com', password: 'short' }),
    ).resolves.toBeUndefined();
  });
});

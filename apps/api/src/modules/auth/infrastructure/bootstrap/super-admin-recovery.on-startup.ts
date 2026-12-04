import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../../../../shared/config/configuration';
import { RecoverSuperAdminUseCase } from '../../application/use-cases/recover-super-admin.use-case';

/**
 * Lost admin password, no shell on the server: set
 * `ADMIN_PASSWORD_RESET=true` (with `BOOTSTRAP_SUPER_ADMIN_EMAIL` and the new
 * `BOOTSTRAP_SUPER_ADMIN_PASSWORD`) in the hosting dashboard. On the next
 * start the API applies RecoverSuperAdminUseCase, then the flag should be
 * removed again. Off by default; it never stops the API from starting —
 * a problem is logged instead (the password itself is never logged).
 */
@Injectable()
export class SuperAdminRecoveryOnStartup implements OnApplicationBootstrap {
  private readonly logger = new Logger('SuperAdminRecovery');

  constructor(
    private readonly config: ConfigService,
    private readonly recoverSuperAdmin: RecoverSuperAdminUseCase,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const recovery = this.config.getOrThrow<AppConfig>('app').superAdminRecovery;
    if (!recovery.enabled) {
      return;
    }
    if (!recovery.email || !recovery.password) {
      this.logger.error(
        'ADMIN_PASSWORD_RESET is on, but BOOTSTRAP_SUPER_ADMIN_EMAIL or BOOTSTRAP_SUPER_ADMIN_PASSWORD is not set — nothing was changed.',
      );
      return;
    }

    try {
      const result = await this.recoverSuperAdmin.execute({
        email: recovery.email,
        password: recovery.password,
      });
      this.logger.warn(
        `Super Admin ${result === 'created' ? 'created' : 'password reset'} for ${recovery.email}. ` +
          'Sign in, then remove ADMIN_PASSWORD_RESET.',
      );
    } catch (error) {
      this.logger.error(
        `Super Admin recovery failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}

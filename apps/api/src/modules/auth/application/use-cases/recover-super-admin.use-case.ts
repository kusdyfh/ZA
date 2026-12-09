import { Inject, Injectable } from '@nestjs/common';
import { ActorType, type ActorRef } from '@za/types';
import { Email } from '../../../identity/domain/value-objects/email.vo';
import { PasswordPolicy } from '../../../identity/domain/policies/password-policy';
import { ROLE_KEYS } from '../../../identity/domain/constants/roles.constants';
import { RoleNotFoundError } from '../../../identity/domain/errors/identity.errors';
import {
  ADMIN_USER_REPOSITORY,
  type AdminUserRepository,
} from '../../../identity/domain/repositories/admin-user.repository';
import {
  ROLE_REPOSITORY,
  type RoleRepository,
} from '../../../identity/domain/repositories/role.repository';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../../../identity/domain/services/password-hasher';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from '../../domain/repositories/refresh-token.repository';

export interface RecoverSuperAdminInput {
  email: string;
  password: string;
}

/** What recovery did: reset an existing account, or created it because none had that email. */
export type RecoverSuperAdminResult = 'password-reset' | 'created';

const SYSTEM_ACTOR: ActorRef = { actorId: null, actorType: ActorType.SYSTEM };

/**
 * Gets the store owner back into the dashboard when the admin password is
 * lost (the production seed only creates the Super Admin once and never
 * changes its password afterwards). Run on purpose by whoever controls the
 * server's environment — see SuperAdminRecoveryOnStartup.
 *
 * The account with this email gets the new password, is re-activated and
 * made Super Admin, and every existing session is signed out. If no account
 * has the email, a Super Admin is created with it.
 */
@Injectable()
export class RecoverSuperAdminUseCase {
  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
    @Inject(ROLE_REPOSITORY) private readonly roles: RoleRepository,
    @Inject(PASSWORD_HASHER) private readonly passwordHasher: PasswordHasher,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
  ) {}

  async execute(
    input: RecoverSuperAdminInput,
  ): Promise<RecoverSuperAdminResult> {
    const email = Email.create(input.email);
    PasswordPolicy.validate(input.password);

    const superAdminRole = await this.roles.findByKey(ROLE_KEYS.SUPER_ADMIN);
    if (!superAdminRole) {
      throw new RoleNotFoundError(ROLE_KEYS.SUPER_ADMIN);
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const existing = await this.adminUsers.findByEmail(email);

    if (!existing) {
      await this.adminUsers.create({
        name: 'Super Admin',
        email,
        passwordHash,
        roleId: superAdminRole.id,
        actor: SYSTEM_ACTOR,
      });
      return 'created';
    }

    existing.changePassword(passwordHash, SYSTEM_ACTOR);
    // Recovery is for a locked-out owner, who may have lost the phone with
    // their authenticator app too — they set two-step verification up again.
    existing.disableTwoFactor();
    existing.activate(SYSTEM_ACTOR);
    if (existing.roleId !== superAdminRole.id) {
      existing.changeRole(superAdminRole.id, SYSTEM_ACTOR);
    }
    await this.adminUsers.save(existing);
    await this.refreshTokens.revokeAllForAdminUser(existing.id);
    return 'password-reset';
  }
}

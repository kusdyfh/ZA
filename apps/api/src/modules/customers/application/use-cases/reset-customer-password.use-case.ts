import { Inject, Injectable } from '@nestjs/common';
import { CustomerPolicy } from '../../domain/policies/customer-policy';
import { PasswordResetLinkInvalidError } from '../../domain/errors/customer.errors';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepository,
} from '../../domain/repositories/customer.repository';
import {
  CUSTOMER_PASSWORD_RESET_TOKEN_REPOSITORY,
  type CustomerPasswordResetTokenRepository,
} from '../../domain/repositories/customer-password-reset-token.repository';
import {
  CUSTOMER_REFRESH_TOKEN_REPOSITORY,
  type CustomerRefreshTokenRepository,
} from '../../domain/repositories/customer-refresh-token.repository';
import {
  CUSTOMER_PASSWORD_HASHER,
  type PasswordHasher,
} from '../../domain/services/password-hasher';
import { hashPasswordResetSecret } from '../../domain/services/password-reset-secret';

export interface ResetCustomerPasswordInput {
  token: string;
  newPassword: string;
}

/**
 * Sets a new password from a staff-created reset link. The link works once;
 * a weak password is refused before the link is used up, so the customer
 * can try again with the same link. Every session is signed out afterwards,
 * as when the password is changed while signed in.
 */
@Injectable()
export class ResetCustomerPasswordUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY) private readonly customers: CustomerRepository,
    @Inject(CUSTOMER_PASSWORD_RESET_TOKEN_REPOSITORY)
    private readonly links: CustomerPasswordResetTokenRepository,
    @Inject(CUSTOMER_PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
    @Inject(CUSTOMER_REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: CustomerRefreshTokenRepository,
  ) {}

  async execute(
    input: ResetCustomerPasswordInput,
    now: Date = new Date(),
  ): Promise<{ customerId: string }> {
    const link = await this.links.findByTokenHash(
      hashPasswordResetSecret(input.token),
    );
    if (!link || link.usedAt || link.expiresAt <= now) {
      throw new PasswordResetLinkInvalidError();
    }
    const customer = await this.customers.findById(link.customerId);
    if (!customer) {
      throw new PasswordResetLinkInvalidError();
    }

    CustomerPolicy.validatePassword(input.newPassword);
    const newHash = await this.passwordHasher.hash(input.newPassword);

    if (!(await this.links.claim(link.id, now))) {
      throw new PasswordResetLinkInvalidError();
    }
    customer.changePassword(newHash);
    await this.customers.save(customer);
    await this.refreshTokens.revokeAllForCustomer(customer.id);
    return { customerId: customer.id };
  }
}

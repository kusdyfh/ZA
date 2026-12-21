import { Inject, Injectable } from '@nestjs/common';
import { CustomerPolicy } from '../../domain/policies/customer-policy';
import {
  CustomerHasNoPhoneError,
  CustomerNotFoundError,
} from '../../domain/errors/customer.errors';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepository,
} from '../../domain/repositories/customer.repository';
import {
  CUSTOMER_PASSWORD_RESET_TOKEN_REPOSITORY,
  type CustomerPasswordResetTokenRepository,
} from '../../domain/repositories/customer-password-reset-token.repository';
import {
  createPasswordResetSecret,
  hashPasswordResetSecret,
} from '../../domain/services/password-reset-secret';

export interface CreatePasswordResetLinkInput {
  customerId: string;
  /** The staff member creating it, kept with the link. */
  createdById: string;
}

export interface CreatePasswordResetLinkResult {
  /** The link's secret. Returned once, never stored. */
  token: string;
  expiresAt: Date;
  /** The account's own number: the only one the link may be sent to. */
  phone: string;
}

/**
 * "Forgot password", phase 1: the customer asks the store on WhatsApp and
 * staff create a one-time link for the account, sent to the account's own
 * phone number. A new link cancels the earlier unused ones.
 */
@Injectable()
export class CreatePasswordResetLinkUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY) private readonly customers: CustomerRepository,
    @Inject(CUSTOMER_PASSWORD_RESET_TOKEN_REPOSITORY)
    private readonly links: CustomerPasswordResetTokenRepository,
  ) {}

  async execute(
    input: CreatePasswordResetLinkInput,
    now: Date = new Date(),
  ): Promise<CreatePasswordResetLinkResult> {
    const customer = await this.customers.findById(input.customerId);
    if (!customer) {
      throw new CustomerNotFoundError(input.customerId);
    }
    if (!customer.phone) {
      throw new CustomerHasNoPhoneError();
    }

    const token = createPasswordResetSecret();
    const expiresAt = new Date(
      now.getTime() + CustomerPolicy.PASSWORD_RESET_LINK_TTL_MINUTES * 60_000,
    );
    await this.links.replaceForCustomer({
      customerId: customer.id,
      tokenHash: hashPasswordResetSecret(token),
      createdById: input.createdById,
      expiresAt,
    });
    return { token, expiresAt, phone: customer.phone };
  }
}

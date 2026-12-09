import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import type { Customer } from '../../domain/entities/customer.entity';
import { Email } from '../../domain/value-objects/email.vo';
import { InvalidCredentialsError } from '../../domain/errors/customer.errors';
import { CustomerPolicy } from '../../domain/policies/customer-policy';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepository,
} from '../../domain/repositories/customer.repository';
import {
  CUSTOMER_PASSWORD_HASHER,
  type PasswordHasher,
} from '../../domain/services/password-hasher';
import {
  CUSTOMER_REFRESH_TOKEN_REPOSITORY,
  type CustomerRefreshTokenRepository,
} from '../../domain/repositories/customer-refresh-token.repository';
import {
  CUSTOMER_TOKEN_SERVICE,
  type CustomerTokenService,
} from '../../domain/services/customer-token.service';
import { LoginLockoutService } from '../../../../infrastructure/security/login-lockout.service';
import { SecurityEventLogger } from '../../../../infrastructure/security/security-event-logger';
import { MergeGuestCartUseCase } from './merge-guest-cart.use-case';

export interface CustomerLoginInput {
  email: string;
  password: string;
  guestToken?: string | null;
  ipAddress?: string | null;
}

export interface CustomerLoginResult {
  accessToken: string;
  refreshToken: string;
  customer: Customer;
}

/**
 * Same anti-enumeration discipline as staff login (ADR 0017 §1) — one
 * generic `InvalidCredentialsError` for unknown email, wrong password,
 * or anything else. Also re-runs the guest cart merge (ADR 0018 §3)
 * whenever a `guestToken` is supplied, since a *returning* customer with
 * an active guest session needs the same treatment as a brand-new one.
 * Past guest orders are never linked by email: the email isn't verified,
 * so that would hand them to whoever registers it (ADR 0018 §4 addendum).
 *
 * Security review (Dec 2026): the same per-email lockout as staff sign-in
 * (5 failures in 15 minutes lock it for 15 minutes, plus an alert email),
 * and an unknown email still costs one password-hash check so response
 * times don't reveal which emails have accounts.
 */
@Injectable()
export class CustomerLoginUseCase {
  private dummyHash: Promise<string> | null = null;

  constructor(
    @Inject(CUSTOMER_REPOSITORY) private readonly customers: CustomerRepository,
    @Inject(CUSTOMER_PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
    @Inject(CUSTOMER_REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: CustomerRefreshTokenRepository,
    @Inject(CUSTOMER_TOKEN_SERVICE)
    private readonly tokens: CustomerTokenService,
    private readonly storeContext: StoreContext,
    private readonly mergeGuestCart: MergeGuestCartUseCase,
    private readonly lockout: LoginLockoutService,
    private readonly securityEvents: SecurityEventLogger,
  ) {}

  async execute(input: CustomerLoginInput): Promise<CustomerLoginResult> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const attempt = {
      scope: 'CUSTOMER' as const,
      email: input.email,
      ipAddress: input.ipAddress,
    };
    await this.lockout.assertNotLocked(attempt);

    let customer: Customer | null = null;
    try {
      const email = Email.create(input.email);
      customer = await this.customers.findByEmail(storeId, email);
    } catch {
      customer = null;
    }

    const passwordMatches = await this.passwordHasher.verify(
      input.password,
      customer ? customer.passwordHash : await this.getDummyHash(),
    );
    if (!customer || !passwordMatches) {
      this.securityEvents.record('login.failed', {
        actorType: 'CUSTOMER',
        userId: customer?.id ?? null,
        email: input.email,
        ipAddress: input.ipAddress ?? null,
        reason: customer ? 'INVALID_PASSWORD' : 'UNKNOWN_EMAIL',
      });
      const lockError = await this.lockout.recordFailure(attempt);
      throw lockError ?? new InvalidCredentialsError();
    }
    await this.lockout.recordSuccess(attempt);
    this.securityEvents.record('login.succeeded', {
      actorType: 'CUSTOMER',
      userId: customer.id,
      ipAddress: input.ipAddress ?? null,
    });

    if (input.guestToken) {
      await this.mergeGuestCart.execute({
        customerId: customer.id,
        guestToken: input.guestToken,
      });
    }

    const familyId = randomUUID();
    const jti = randomUUID();
    const accessToken = await this.tokens.signAccessToken(customer.id);
    const refreshToken = await this.tokens.signRefreshToken(
      customer.id,
      jti,
      familyId,
    );
    await this.refreshTokens.create({
      jti,
      familyId,
      customerId: customer.id,
      expiresAt: new Date(
        Date.now() + CustomerPolicy.REFRESH_TOKEN_TTL_SECONDS * 1000,
      ),
    });

    return { accessToken, refreshToken, customer };
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.passwordHasher.hash(
      'za-store-timing-dummy-password',
    );
    return this.dummyHash;
  }
}

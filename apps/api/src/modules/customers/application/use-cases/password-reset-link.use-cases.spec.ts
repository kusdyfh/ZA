import { CreatePasswordResetLinkUseCase } from './create-password-reset-link.use-case';
import { ResetCustomerPasswordUseCase } from './reset-customer-password.use-case';
import type { CustomerRepository } from '../../domain/repositories/customer.repository';
import type {
  CustomerPasswordResetLink,
  CustomerPasswordResetTokenRepository,
} from '../../domain/repositories/customer-password-reset-token.repository';
import type { CustomerRefreshTokenRepository } from '../../domain/repositories/customer-refresh-token.repository';
import type { PasswordHasher } from '../../domain/services/password-hasher';
import { hashPasswordResetSecret } from '../../domain/services/password-reset-secret';
import { Customer } from '../../domain/entities/customer.entity';
import { Email } from '../../domain/value-objects/email.vo';
import {
  CustomerHasNoPhoneError,
  CustomerNotFoundError,
  PasswordResetLinkInvalidError,
  WeakPasswordError,
} from '../../domain/errors/customer.errors';

const NOW = new Date('2026-12-19T12:00:00.000Z');

function buildCustomer(phone: string | null = '+9647701234567'): Customer {
  return Customer.reconstitute({
    id: 'customer-1',
    storeId: 'store-1',
    email: Email.create('sara@example.com'),
    passwordHash: 'old-hash',
    firstName: 'Sara',
    lastName: 'Ali',
    phone,
    marketingOptIn: false,
    cartToken: 'cart-token-1',
    createdAt: NOW,
    updatedAt: NOW,
  });
}

function mockCustomers(): jest.Mocked<CustomerRepository> {
  return {
    create: jest.fn(),
    findById: jest.fn(),
    findByEmail: jest.fn(),
    save: jest.fn(),
  };
}

function mockLinks(): jest.Mocked<CustomerPasswordResetTokenRepository> {
  return {
    replaceForCustomer: jest.fn(),
    findByTokenHash: jest.fn(),
    claim: jest.fn().mockResolvedValue(true),
  };
}

describe('CreatePasswordResetLinkUseCase', () => {
  it('creates a 30-minute link for the account and keeps only its hash', async () => {
    const customers = mockCustomers();
    const links = mockLinks();
    customers.findById.mockResolvedValue(buildCustomer());
    const useCase = new CreatePasswordResetLinkUseCase(customers, links);

    const result = await useCase.execute(
      { customerId: 'customer-1', createdById: 'admin-1' },
      NOW,
    );

    expect(result.phone).toBe('+9647701234567');
    expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(result.expiresAt).toEqual(new Date('2026-12-19T12:30:00.000Z'));
    expect(links.replaceForCustomer).toHaveBeenCalledWith({
      customerId: 'customer-1',
      tokenHash: hashPasswordResetSecret(result.token),
      createdById: 'admin-1',
      expiresAt: result.expiresAt,
    });
  });

  it('refuses an account with no phone number to send the link to', async () => {
    const customers = mockCustomers();
    const links = mockLinks();
    customers.findById.mockResolvedValue(buildCustomer(null));
    const useCase = new CreatePasswordResetLinkUseCase(customers, links);

    await expect(
      useCase.execute({ customerId: 'customer-1', createdById: 'admin-1' }),
    ).rejects.toThrow(CustomerHasNoPhoneError);
    expect(links.replaceForCustomer).not.toHaveBeenCalled();
  });

  it('refuses an unknown customer', async () => {
    const customers = mockCustomers();
    customers.findById.mockResolvedValue(null);
    const useCase = new CreatePasswordResetLinkUseCase(customers, mockLinks());

    await expect(
      useCase.execute({ customerId: 'nope', createdById: 'admin-1' }),
    ).rejects.toThrow(CustomerNotFoundError);
  });
});

describe('ResetCustomerPasswordUseCase', () => {
  const token = 'a'.repeat(43);
  let customers: jest.Mocked<CustomerRepository>;
  let links: jest.Mocked<CustomerPasswordResetTokenRepository>;
  let hasher: jest.Mocked<PasswordHasher>;
  let refreshTokens: jest.Mocked<CustomerRefreshTokenRepository>;
  let useCase: ResetCustomerPasswordUseCase;

  const link = (over: Partial<CustomerPasswordResetLink> = {}) => ({
    id: 'link-1',
    customerId: 'customer-1',
    expiresAt: new Date('2026-12-19T12:20:00.000Z'),
    usedAt: null,
    ...over,
  });

  beforeEach(() => {
    customers = mockCustomers();
    links = mockLinks();
    hasher = {
      hash: jest.fn().mockResolvedValue('new-hash'),
      verify: jest.fn(),
    };
    refreshTokens = {
      create: jest.fn(),
      findByJti: jest.fn(),
      save: jest.fn(),
      revokeFamily: jest.fn(),
      revokeAllForCustomer: jest.fn(),
    };
    customers.findById.mockResolvedValue(buildCustomer());
    useCase = new ResetCustomerPasswordUseCase(
      customers,
      links,
      hasher,
      refreshTokens,
    );
  });

  it('sets the new password, uses up the link and signs out every session', async () => {
    links.findByTokenHash.mockResolvedValue(link());
    const customer = buildCustomer();
    customers.findById.mockResolvedValue(customer);

    await expect(
      useCase.execute({ token, newPassword: 'a-brand-new-password' }, NOW),
    ).resolves.toEqual({ customerId: 'customer-1' });

    expect(links.findByTokenHash).toHaveBeenCalledWith(
      hashPasswordResetSecret(token),
    );
    expect(links.claim).toHaveBeenCalledWith('link-1', NOW);
    expect(customer.passwordHash).toBe('new-hash');
    expect(customers.save).toHaveBeenCalledWith(customer);
    expect(refreshTokens.revokeAllForCustomer).toHaveBeenCalledWith(
      'customer-1',
    );
  });

  it.each([
    ['unknown', null],
    ['expired', link({ expiresAt: NOW })],
    ['already used', link({ usedAt: new Date('2026-12-19T11:59:00.000Z') })],
  ])('refuses an %s link', async (_label, found) => {
    links.findByTokenHash.mockResolvedValue(found);

    await expect(
      useCase.execute({ token, newPassword: 'a-brand-new-password' }, NOW),
    ).rejects.toThrow(PasswordResetLinkInvalidError);
    expect(customers.save).not.toHaveBeenCalled();
  });

  it('keeps the link usable when the new password is too weak', async () => {
    links.findByTokenHash.mockResolvedValue(link());

    await expect(
      useCase.execute({ token, newPassword: 'short' }, NOW),
    ).rejects.toThrow(WeakPasswordError);
    expect(links.claim).not.toHaveBeenCalled();
  });

  it('sets nothing when another request used the link first', async () => {
    links.findByTokenHash.mockResolvedValue(link());
    links.claim.mockResolvedValue(false);

    await expect(
      useCase.execute({ token, newPassword: 'a-brand-new-password' }, NOW),
    ).rejects.toThrow(PasswordResetLinkInvalidError);
    expect(customers.save).not.toHaveBeenCalled();
    expect(refreshTokens.revokeAllForCustomer).not.toHaveBeenCalled();
  });
});

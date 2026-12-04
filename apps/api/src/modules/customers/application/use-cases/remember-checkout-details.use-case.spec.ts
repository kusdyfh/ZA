import { RememberCheckoutDetailsUseCase, type CheckoutAddress } from './remember-checkout-details.use-case';
import type { CustomerRepository } from '../../domain/repositories/customer.repository';
import type { CustomerAddressRepository } from '../../domain/repositories/customer-address.repository';
import { Customer } from '../../domain/entities/customer.entity';
import { CustomerAddress, type CustomerAddressProps } from '../../domain/entities/customer-address.entity';
import { Email } from '../../domain/value-objects/email.vo';
import { CustomerNotFoundError, InvalidAddressError } from '../../domain/errors/customer.errors';

function buildCustomer(phone: string | null = '+9647701234567'): Customer {
  return Customer.reconstitute({
    id: 'customer-1',
    storeId: 'store-1',
    email: Email.create('jane@example.com'),
    passwordHash: 'hash',
    firstName: 'Jane',
    lastName: 'Doe',
    phone,
    marketingOptIn: false,
    cartToken: 'cart-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

const BASRA: CheckoutAddress & { line2: string | null } = {
  fullName: 'Jane Doe',
  phone: '+9647701234567',
  line1: 'Al-Ashar Street 12',
  line2: null,
  city: 'Basra',
  governorate: 'Basra',
  country: 'Iraq',
};

function buildAddress(overrides: Partial<CustomerAddressProps> = {}): CustomerAddress {
  return CustomerAddress.reconstitute({
    id: 'addr-1',
    customerId: 'customer-1',
    ...BASRA,
    isDefault: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });
}

describe('RememberCheckoutDetailsUseCase', () => {
  let customers: Pick<jest.Mocked<CustomerRepository>, 'findById' | 'save'>;
  let addresses: jest.Mocked<CustomerAddressRepository>;
  let useCase: RememberCheckoutDetailsUseCase;

  beforeEach(() => {
    customers = { findById: jest.fn().mockResolvedValue(buildCustomer()), save: jest.fn() };
    addresses = {
      create: jest.fn((data) => Promise.resolve(buildAddress({ id: 'new', ...data }))),
      findById: jest.fn(),
      update: jest.fn((id, data) => Promise.resolve(buildAddress({ id, ...data }))),
      delete: jest.fn(),
      listByCustomerId: jest.fn().mockResolvedValue([]),
    };
    useCase = new RememberCheckoutDetailsUseCase(customers as unknown as CustomerRepository, addresses);
  });

  it("saves a first checkout's address as the account's default address", async () => {
    await useCase.execute({ customerId: 'customer-1', address: BASRA });

    expect(addresses.create).toHaveBeenCalledWith({ customerId: 'customer-1', ...BASRA, isDefault: true });
    expect(addresses.update).not.toHaveBeenCalled();
  });

  it('updates the saved address the checkout started from with what was entered', async () => {
    addresses.listByCustomerId.mockResolvedValue([buildAddress({ id: 'addr-1', line1: 'Old street 1' })]);

    await useCase.execute({ customerId: 'customer-1', addressId: 'addr-1', address: { ...BASRA, line1: 'New street 9' } });

    expect(addresses.update).toHaveBeenCalledWith('addr-1', expect.objectContaining({ line1: 'New street 9', isDefault: true }));
    expect(addresses.create).not.toHaveBeenCalled();
  });

  it("does not touch another customer's address id; it adds a new one instead", async () => {
    addresses.listByCustomerId.mockResolvedValue([]);

    await useCase.execute({ customerId: 'customer-1', addressId: 'someone-elses', address: BASRA });

    expect(addresses.update).not.toHaveBeenCalled();
    expect(addresses.create).toHaveBeenCalled();
  });

  it('reuses an identical saved address instead of adding a duplicate, and makes it the default', async () => {
    addresses.listByCustomerId.mockResolvedValue([
      buildAddress({ id: 'home', isDefault: true, line1: 'Home 1', city: 'Baghdad', governorate: 'Baghdad' }),
      buildAddress({ id: 'work', isDefault: false }),
    ]);

    await useCase.execute({ customerId: 'customer-1', address: { ...BASRA, line1: ' al-ashar street 12 ' } });

    expect(addresses.create).not.toHaveBeenCalled();
    expect(addresses.update).toHaveBeenCalledWith('work', expect.objectContaining({ isDefault: true }));
  });

  it("leaves the account phone alone unless the customer asked to save the order's phone", async () => {
    await useCase.execute({ customerId: 'customer-1', address: BASRA });
    expect(customers.save).not.toHaveBeenCalled();
  });

  it('saves the order phone to the account when asked', async () => {
    const result = await useCase.execute({ customerId: 'customer-1', address: BASRA, accountPhone: '07809998877' });

    expect(result.phoneUpdated).toBe(true);
    const saved = customers.save.mock.calls[0]![0];
    expect(saved.phone).toBe('+9647809998877');
    expect(saved.firstName).toBe('Jane');
  });

  it('rejects an address that is not a valid delivery address', async () => {
    await expect(
      useCase.execute({ customerId: 'customer-1', address: { ...BASRA, city: 'Erbil' } }),
    ).rejects.toThrow(InvalidAddressError);
    expect(addresses.create).not.toHaveBeenCalled();
  });

  it('needs an existing customer', async () => {
    customers.findById.mockResolvedValue(null);
    await expect(useCase.execute({ customerId: 'ghost', address: BASRA })).rejects.toThrow(CustomerNotFoundError);
  });
});

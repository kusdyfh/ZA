import { SearchCustomersUseCase } from './search-customers.use-case';
import type { CustomerRepository } from '../../domain/repositories/customer.repository';
import type { CustomerSearchRepository } from '../../domain/repositories/customer-search.repository';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { Customer } from '../../domain/entities/customer.entity';
import { Email } from '../../domain/value-objects/email.vo';

function buildCustomer(storeId = 'store-1'): Customer {
  return Customer.reconstitute({
    id: 'customer-1',
    storeId,
    email: Email.create('sara@example.com'),
    passwordHash: 'hash',
    firstName: 'Sara',
    lastName: 'Ali',
    phone: '+9647701234567',
    marketingOptIn: false,
    cartToken: 'cart-token-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

describe('SearchCustomersUseCase', () => {
  let customers: jest.Mocked<CustomerRepository>;
  let search: jest.Mocked<CustomerSearchRepository>;
  let useCase: SearchCustomersUseCase;

  beforeEach(() => {
    customers = {
      create: jest.fn(),
      findById: jest.fn().mockResolvedValue(null),
      findByEmail: jest.fn().mockResolvedValue(null),
      save: jest.fn(),
    };
    search = { findByPhone: jest.fn().mockResolvedValue([]) };
    const storeContext = {
      getCurrentStoreId: () => Promise.resolve('store-1'),
    } as unknown as StoreContext;
    useCase = new SearchCustomersUseCase(customers, search, storeContext);
  });

  it('finds an account by email, whatever its case', async () => {
    const customer = buildCustomer();
    customers.findByEmail.mockResolvedValue(customer);

    await expect(
      useCase.execute({ query: ' Sara@Example.com ' }),
    ).resolves.toEqual([customer]);
    expect(customers.findByEmail.mock.calls[0]?.[1].toString()).toBe(
      'sara@example.com',
    );
  });

  it('finds accounts by an Iraqi mobile written any common way', async () => {
    await useCase.execute({ query: '0770 123 4567' });

    expect(search.findByPhone).toHaveBeenCalledWith(
      'store-1',
      '+9647701234567',
      10,
    );
  });

  it('finds an account by its id, only in this store', async () => {
    customers.findById.mockResolvedValueOnce(buildCustomer());
    await expect(
      useCase.execute({ query: 'customer-1' }),
    ).resolves.toHaveLength(1);

    customers.findById.mockResolvedValueOnce(buildCustomer('store-2'));
    await expect(useCase.execute({ query: 'customer-1' })).resolves.toEqual([]);
  });

  it('returns nothing for an email that cannot be one', async () => {
    await expect(useCase.execute({ query: 'not an @ email' })).resolves.toEqual(
      [],
    );
    expect(customers.findByEmail).not.toHaveBeenCalled();
  });
});

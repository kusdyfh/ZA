import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import type {
  CustomerDirectoryEntry,
  CustomerDirectoryRepository,
} from '../../domain/repositories/customer-directory.repository';
import { ListCustomersUseCase } from './list-customers.use-case';

const entry: CustomerDirectoryEntry = {
  id: 'customer-1',
  firstName: 'Sara',
  lastName: 'Ali',
  email: 'sara@example.com',
  phone: '+9647701234567',
  marketingOptIn: false,
  orderCount: 2,
  createdAt: new Date('2026-12-20T10:00:00.000Z'),
};

describe('ListCustomersUseCase', () => {
  let directory: jest.Mocked<CustomerDirectoryRepository>;
  let useCase: ListCustomersUseCase;

  beforeEach(() => {
    directory = {
      list: jest.fn().mockResolvedValue({ entries: [entry], total: 41 }),
    };
    const storeContext = {
      getCurrentStoreId: () => Promise.resolve('store-1'),
    } as unknown as StoreContext;
    useCase = new ListCustomersUseCase(directory, storeContext);
  });

  it('lists every account of the store, newest first, a page at a time', async () => {
    await expect(useCase.execute({ page: 3, limit: 20 })).resolves.toEqual({
      entries: [entry],
      total: 41,
      page: 3,
      limit: 20,
    });
    expect(directory.list).toHaveBeenCalledWith({
      storeId: 'store-1',
      filter: null,
      sort: { field: 'createdAt', direction: 'desc' },
      skip: 40,
      take: 20,
    });
  });

  it('passes on what staff searched for and how they sorted', async () => {
    await useCase.execute({
      search: ' 0770 123 ',
      sort: 'orderCount:desc',
      page: 1,
      limit: 50,
    });

    expect(directory.list).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: { text: '0770 123', words: [], phoneDigits: '770123' },
        sort: { field: 'orderCount', direction: 'desc' },
        skip: 0,
        take: 50,
      }),
    );
  });

  it('keeps the page and its size within bounds', async () => {
    const result = await useCase.execute({ page: 0, limit: 1000 });

    expect(result).toMatchObject({ page: 1, limit: 100 });
    expect(directory.list).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 100 }),
    );
  });
});

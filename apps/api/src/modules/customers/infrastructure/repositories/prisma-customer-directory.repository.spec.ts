import type { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { readCustomerSearch } from '../../domain/services/customer-directory-query';
import {
  PrismaCustomerDirectoryRepository,
  customerDirectoryOrderBy,
  customerDirectoryWhere,
} from './prisma-customer-directory.repository';

describe('customerDirectoryWhere', () => {
  it("lists every account of the store, and only that store's", () => {
    expect(customerDirectoryWhere('store-1', null)).toEqual({
      storeId: 'store-1',
    });
  });

  it('finds a phone number by its digits, and still by id or email', () => {
    expect(
      customerDirectoryWhere('store-1', readCustomerSearch('0770 123')),
    ).toEqual({
      storeId: 'store-1',
      OR: [
        { id: '0770 123' },
        { email: { contains: '0770 123', mode: 'insensitive' } },
        { phone: { contains: '770123' } },
      ],
    });
  });

  it('wants every word in the first name, the last name or the email', () => {
    const where = customerDirectoryWhere(
      'store-1',
      readCustomerSearch('sara ali'),
    );
    expect(where.storeId).toBe('store-1');
    expect(where.OR).toContainEqual({ id: 'sara ali' });
    expect(where.OR).toContainEqual({
      AND: ['sara', 'ali'].map((word) => ({
        OR: [
          { firstName: { contains: word, mode: 'insensitive' } },
          { lastName: { contains: word, mode: 'insensitive' } },
          { email: { contains: word, mode: 'insensitive' } },
        ],
      })),
    });
  });
});

describe('customerDirectoryOrderBy', () => {
  it('ends every order on something unique, so pages never overlap', () => {
    for (const field of ['createdAt', 'name', 'email', 'orderCount'] as const) {
      const orderBy = customerDirectoryOrderBy({ field, direction: 'desc' });
      expect(orderBy[orderBy.length - 1]).toHaveProperty('id');
    }
  });

  it('sorts by name, then surname', () => {
    expect(
      customerDirectoryOrderBy({ field: 'name', direction: 'asc' }),
    ).toEqual([{ firstName: 'asc' }, { lastName: 'asc' }, { id: 'asc' }]);
  });

  it('sorts by how many orders an account placed', () => {
    expect(
      customerDirectoryOrderBy({ field: 'orderCount', direction: 'desc' })[0],
    ).toEqual({ orders: { _count: 'desc' } });
  });
});

describe('PrismaCustomerDirectoryRepository', () => {
  it('reads one page and the total in one go, with each order count', async () => {
    const createdAt = new Date('2026-12-20T10:00:00.000Z');
    const findMany = jest.fn().mockReturnValue('find-many');
    const count = jest.fn().mockReturnValue('count');
    const $transaction = jest.fn().mockResolvedValue([
      [
        {
          id: 'customer-1',
          firstName: 'Sara',
          lastName: 'Ali',
          email: 'sara@example.com',
          phone: '+9647701234567',
          marketingOptIn: true,
          createdAt,
          _count: { orders: 3 },
        },
      ],
      41,
    ]);
    const prisma = {
      $transaction,
      customer: { findMany, count },
    } as unknown as PrismaService;

    const page = await new PrismaCustomerDirectoryRepository(prisma).list({
      storeId: 'store-1',
      filter: null,
      sort: { field: 'createdAt', direction: 'desc' },
      skip: 20,
      take: 20,
    });

    expect($transaction).toHaveBeenCalledWith(['find-many', 'count']);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { storeId: 'store-1' },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: 20,
        take: 20,
      }),
    );
    // Never the password hash or the cart token.
    const select = (findMany.mock.calls[0] as [{ select: object }])[0].select;
    expect(select).not.toHaveProperty('passwordHash');
    expect(select).not.toHaveProperty('cartToken');
    expect(count).toHaveBeenCalledWith({ where: { storeId: 'store-1' } });
    expect(page).toEqual({
      entries: [
        {
          id: 'customer-1',
          firstName: 'Sara',
          lastName: 'Ali',
          email: 'sara@example.com',
          phone: '+9647701234567',
          marketingOptIn: true,
          createdAt,
          orderCount: 3,
        },
      ],
      total: 41,
    });
  });
});

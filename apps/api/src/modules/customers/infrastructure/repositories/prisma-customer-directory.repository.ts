import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type {
  CustomerDirectoryPage,
  CustomerDirectoryQuery,
  CustomerDirectoryRepository,
} from '../../domain/repositories/customer-directory.repository';
import type {
  CustomerDirectoryFilter,
  CustomerDirectorySort,
} from '../../domain/services/customer-directory-query';

/** The accounts a search matches, in this store only. */
export function customerDirectoryWhere(
  storeId: string,
  filter: CustomerDirectoryFilter | null,
): Prisma.CustomerWhereInput {
  if (!filter) return { storeId };

  const matches: Prisma.CustomerWhereInput[] = [
    { id: filter.text },
    { email: { contains: filter.text, mode: 'insensitive' } },
  ];
  if (filter.phoneDigits) {
    matches.push({ phone: { contains: filter.phoneDigits } });
  }
  if (filter.words.length > 0) {
    matches.push({
      AND: filter.words.map((word) => ({
        OR: [
          { firstName: { contains: word, mode: 'insensitive' } },
          { lastName: { contains: word, mode: 'insensitive' } },
          { email: { contains: word, mode: 'insensitive' } },
        ],
      })),
    });
  }
  return { storeId, OR: matches };
}

/** Always ends on the id, so no account shows on two pages or on none. */
export function customerDirectoryOrderBy({
  field,
  direction,
}: CustomerDirectorySort): Prisma.CustomerOrderByWithRelationInput[] {
  switch (field) {
    case 'name':
      return [{ firstName: direction }, { lastName: direction }, { id: 'asc' }];
    case 'email':
      return [{ email: direction }, { id: 'asc' }];
    case 'orderCount':
      return [
        { orders: { _count: direction } },
        { createdAt: 'desc' },
        { id: 'asc' },
      ];
    case 'createdAt':
      return [{ createdAt: direction }, { id: direction }];
  }
}

@Injectable()
export class PrismaCustomerDirectoryRepository implements CustomerDirectoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: CustomerDirectoryQuery): Promise<CustomerDirectoryPage> {
    const where = customerDirectoryWhere(query.storeId, query.filter);
    const [records, total] = await this.prisma.$transaction([
      this.prisma.customer.findMany({
        where,
        orderBy: customerDirectoryOrderBy(query.sort),
        skip: query.skip,
        take: query.take,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          marketingOptIn: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
      }),
      this.prisma.customer.count({ where }),
    ]);
    return {
      entries: records.map(({ _count, ...record }) => ({
        ...record,
        orderCount: _count.orders,
      })),
      total,
    };
  }
}

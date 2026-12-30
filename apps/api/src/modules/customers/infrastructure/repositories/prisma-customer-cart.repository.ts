import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type {
  CustomerCart,
  CustomerCartCounts,
  CustomerCartQuery,
  CustomerCartRepository,
} from '../../domain/repositories/customer-cart.repository';
import type { CustomerDirectoryFilter } from '../../domain/services/customer-directory-query';

const CART_ITEMS = {
  items: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: {
      variant: {
        include: {
          color: true,
          size: true,
          product: {
            include: {
              media: {
                where: { type: 'IMAGE' },
                orderBy: [{ isCover: 'desc' }, { sortOrder: 'asc' }],
              },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.CartInclude;

type CartRecord = Prisma.CartGetPayload<{ include: typeof CART_ITEMS }>;

/** The photo of the piece's own color, or else one of any color, or else the first. */
export function photoOf(
  media: ReadonlyArray<{ url: string; colorId: string | null }>,
  colorId: string | null,
): string | null {
  const photo =
    (colorId && media.find((entry) => entry.colorId === colorId)) ||
    media.find((entry) => entry.colorId === null) ||
    media[0];
  return photo?.url ?? null;
}

/** The same matching as the customer list's search (`customerDirectoryWhere`). */
function matching(filter: CustomerDirectoryFilter | null): Prisma.Sql {
  if (!filter) return Prisma.empty;
  const has = (column: Prisma.Sql, text: string) =>
    Prisma.sql`strpos(lower(${column}), lower(${text})) > 0`;
  const email = Prisma.sql`cu."email"`;
  const either = [
    Prisma.sql`cu."id" = ${filter.text}`,
    has(email, filter.text),
  ];
  if (filter.phoneDigits) {
    either.push(has(Prisma.sql`cu."phone"`, filter.phoneDigits));
  }
  if (filter.words.length > 0) {
    const words = filter.words.map(
      (word) =>
        Prisma.sql`(${has(Prisma.sql`cu."firstName"`, word)} OR ${has(Prisma.sql`cu."lastName"`, word)} OR ${has(email, word)})`,
    );
    either.push(Prisma.sql`(${Prisma.join(words, ' AND ')})`);
  }
  return Prisma.sql`AND (${Prisma.join(either, ' OR ')})`;
}

/**
 * An account's cart is the one whose token is the account's own (ADR 0018 §3);
 * there is no foreign key between the two, so they are matched here in SQL.
 */
const CARTS_WITH_OWNERS = Prisma.sql`
  FROM "carts" c
  JOIN "cart_items" i ON i."cartId" = c."id"
  LEFT JOIN "customers" cu
    ON cu."cartToken" = c."guestToken" AND cu."storeId" = c."storeId"`;

@Injectable()
export class PrismaCustomerCartRepository implements CustomerCartRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    query: CustomerCartQuery,
  ): Promise<{ carts: CustomerCart[]; total: number }> {
    const where = Prisma.sql`
      WHERE c."storeId" = ${query.storeId}
        AND ${query.owner === 'customers' ? Prisma.sql`cu."id" IS NOT NULL` : Prisma.sql`cu."id" IS NULL`}
        ${matching(query.filter)}`;
    const [rows, [count]] = await this.prisma.$transaction([
      this.prisma.$queryRaw<
        { id: string; customerId: string | null; lastActivityAt: Date }[]
      >`
        SELECT c."id", cu."id" AS "customerId",
          MAX(i."updatedAt") AS "lastActivityAt"
        ${CARTS_WITH_OWNERS}
        ${where}
        GROUP BY c."id", cu."id"
        ORDER BY "lastActivityAt" DESC, c."id" ASC
        LIMIT ${query.take} OFFSET ${query.skip}`,
      this.prisma.$queryRaw<{ total: number }[]>`
        SELECT COUNT(DISTINCT c."id")::int AS "total"
        ${CARTS_WITH_OWNERS}
        ${where}`,
    ]);

    const [records, customers] = await Promise.all([
      this.prisma.cart.findMany({
        where: { id: { in: rows.map((row) => row.id) } },
        include: CART_ITEMS,
      }),
      this.prisma.customer.findMany({
        where: {
          id: { in: rows.flatMap((row) => row.customerId ?? []) },
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          marketingOptIn: true,
        },
      }),
    ]);

    const carts = rows.flatMap((row): CustomerCart[] => {
      const record = records.find(({ id }) => id === row.id);
      // Emptied (or ordered) between the two reads.
      if (!record || record.items.length === 0) return [];
      return [
        {
          id: row.id,
          customer: customers.find(({ id }) => id === row.customerId) ?? null,
          items: record.items.map(toItem),
          lastActivityAt: row.lastActivityAt,
        },
      ];
    });
    return { carts, total: count?.total ?? 0 };
  }

  async counts(storeId: string): Promise<CustomerCartCounts> {
    const [counts] = await this.prisma.$queryRaw<CustomerCartCounts[]>`
      SELECT
        COUNT(DISTINCT c."id") FILTER (WHERE cu."id" IS NOT NULL)::int AS "customers",
        COUNT(DISTINCT c."id") FILTER (WHERE cu."id" IS NULL)::int AS "guests"
      ${CARTS_WITH_OWNERS}
      WHERE c."storeId" = ${storeId}`;
    return counts ?? { customers: 0, guests: 0 };
  }
}

function toItem({
  variantId,
  quantity,
  variant,
}: CartRecord['items'][number]): CustomerCart['items'][number] {
  const { product, color, size } = variant;
  return {
    variantId,
    productId: product.id,
    productName: product.name,
    placements: product.placements,
    colorName: color?.name ?? null,
    colorHex: color?.hexCode ?? null,
    sizeLabel: size?.label ?? null,
    photoUrl: photoOf(product.media, variant.colorId),
    quantity,
    // The same price the cart shows (`GetCartUseCase`).
    unitPrice: (
      variant.priceOverride ??
      product.discountPrice ??
      product.price
    ).toNumber(),
    currencyCode: product.currencyCode,
  };
}

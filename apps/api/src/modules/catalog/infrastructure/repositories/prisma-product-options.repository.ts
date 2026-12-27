import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { PRODUCT_MEDIA_TYPE } from '../../domain/constants/product-media-type.constants';
import type {
  ProductOptions,
  ProductOptionsRepository,
} from '../../domain/repositories/product-options.repository';
import { ProductVariantMapper } from '../mappers/product-variant.mapper';

@Injectable()
export class PrismaProductOptionsRepository implements ProductOptionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listByProducts(
    storeId: string,
    productIds: string[],
  ): Promise<ProductOptions[]> {
    if (productIds.length === 0) return [];
    const records = await this.prisma.product.findMany({
      where: { storeId, id: { in: productIds } },
      select: {
        id: true,
        currencyCode: true,
        variants: {
          // The id breaks ties: variants saved together can share a time.
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            priceOverride: true,
            color: { select: { id: true, name: true, hexCode: true } },
            size: { select: { id: true, label: true, sortOrder: true } },
            // Orders take their pieces from the default warehouse.
            stocks: {
              where: { warehouse: { isDefault: true } },
              select: { quantity: true },
            },
            reservations: {
              where: { status: 'ACTIVE', warehouse: { isDefault: true } },
              select: { quantity: true },
            },
          },
        },
        media: {
          where: { type: PRODUCT_MEDIA_TYPE.IMAGE },
          orderBy: { sortOrder: 'asc' },
          select: { url: true, colorId: true },
        },
        colorNotes: { select: { colorId: true, note: true } },
      },
    });

    return records.map((record) => ({
      productId: record.id,
      variants: record.variants.map((variant) => ({
        id: variant.id,
        colorId: variant.color?.id ?? null,
        sizeId: variant.size?.id ?? null,
        priceOverride: ProductVariantMapper.toPriceOverride(
          variant.priceOverride,
          record.currencyCode,
        ),
        inStock: total(variant.stocks) > total(variant.reservations),
      })),
      colors: distinct(record.variants.map((variant) => variant.color)),
      sizes: distinct(record.variants.map((variant) => variant.size))
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(({ id, label }) => ({ id, label })),
      photos: record.media,
      colorNotes: record.colorNotes,
    }));
  }
}

const total = (rows: Array<{ quantity: number }>): number =>
  rows.reduce((sum, { quantity }) => sum + quantity, 0);

/** The first of each id, in the order they appear. */
function distinct<T extends { id: string }>(items: Array<T | null>): T[] {
  const byId = new Map<string, T>();
  for (const item of items) {
    if (item && !byId.has(item.id)) byId.set(item.id, item);
  }
  return [...byId.values()];
}

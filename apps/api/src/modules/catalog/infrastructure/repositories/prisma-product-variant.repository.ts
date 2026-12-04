import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { ProductVariant } from '../../domain/entities/product-variant.entity';
import type {
  CreateProductVariantData,
  ProductVariantRepository,
} from '../../domain/repositories/product-variant.repository';
import type {
  ProductVariantSetRepository,
  VariantSetChange,
} from '../../domain/repositories/product-variant-set.repository';
import { ProductVariantMapper } from '../mappers/product-variant.mapper';

const withProductCurrency = { include: { product: { select: { currencyCode: true } } } } as const;

@Injectable()
export class PrismaProductVariantRepository implements ProductVariantRepository, ProductVariantSetRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateProductVariantData): Promise<ProductVariant> {
    const record = await this.prisma.productVariant.create({
      data: {
        storeId: data.storeId,
        productId: data.productId,
        sku: data.sku,
        barcode: data.barcode,
        colorId: data.colorId,
        sizeId: data.sizeId,
        priceOverride: data.priceOverride?.toDecimalString() ?? null,
      },
      ...withProductCurrency,
    });
    return ProductVariantMapper.toDomain(record, record.product.currencyCode);
  }

  async save(variant: ProductVariant): Promise<void> {
    const props = variant.toProps();
    await this.prisma.productVariant.update({
      where: { id: props.id },
      data: {
        sku: props.sku,
        barcode: props.barcode,
        colorId: props.colorId,
        sizeId: props.sizeId,
        priceOverride: props.priceOverride?.toDecimalString() ?? null,
      },
    });
  }

  async findById(storeId: string, id: string): Promise<ProductVariant | null> {
    const record = await this.prisma.productVariant.findFirst({
      where: { id, storeId },
      ...withProductCurrency,
    });
    return record ? ProductVariantMapper.toDomain(record, record.product.currencyCode) : null;
  }

  async findBySku(storeId: string, sku: string): Promise<ProductVariant | null> {
    const record = await this.prisma.productVariant.findUnique({
      where: { storeId_sku: { storeId, sku } },
      ...withProductCurrency,
    });
    return record ? ProductVariantMapper.toDomain(record, record.product.currencyCode) : null;
  }

  async findByBarcode(storeId: string, barcode: string): Promise<ProductVariant | null> {
    const record = await this.prisma.productVariant.findUnique({
      where: { storeId_barcode: { storeId, barcode } },
      ...withProductCurrency,
    });
    return record ? ProductVariantMapper.toDomain(record, record.product.currencyCode) : null;
  }

  async listByProduct(storeId: string, productId: string): Promise<ProductVariant[]> {
    const records = await this.prisma.productVariant.findMany({
      where: { storeId, productId },
      orderBy: { createdAt: 'asc' },
      ...withProductCurrency,
    });
    return records.map((record) => ProductVariantMapper.toDomain(record, record.product.currencyCode));
  }

  async countByProduct(storeId: string, productId: string): Promise<number> {
    return this.prisma.productVariant.count({ where: { storeId, productId } });
  }

  async delete(storeId: string, id: string): Promise<void> {
    await this.prisma.productVariant.deleteMany({ where: { id, storeId } });
  }

  async listBySkusOrBarcodes(storeId: string, skus: string[], barcodes: string[]): Promise<ProductVariant[]> {
    if (skus.length === 0 && barcodes.length === 0) {
      return [];
    }
    const records = await this.prisma.productVariant.findMany({
      where: {
        storeId,
        OR: [
          ...(skus.length > 0 ? [{ sku: { in: skus } }] : []),
          ...(barcodes.length > 0 ? [{ barcode: { in: barcodes } }] : []),
        ],
      },
      ...withProductCurrency,
    });
    return records.map((record) => ProductVariantMapper.toDomain(record, record.product.currencyCode));
  }

  async replaceForProduct(storeId: string, productId: string, change: VariantSetChange): Promise<ProductVariant[]> {
    return this.prisma.$transaction(async (tx) => {
      if (change.deleteIds.length > 0) {
        await tx.productVariant.deleteMany({ where: { storeId, productId, id: { in: change.deleteIds } } });
      }

      // Rows whose SKU or barcode changes are first parked on placeholder values, so two kept
      // variants can swap SKUs (or barcodes) without tripping the unique indexes mid-way.
      const current = await tx.productVariant.findMany({
        where: { storeId, productId, id: { in: change.updates.map((row) => row.id) } },
        select: { id: true, sku: true, barcode: true },
      });
      const currentById = new Map(current.map((row) => [row.id, row]));
      const moving = change.updates.filter((row) => {
        const before = currentById.get(row.id);
        return before !== undefined && (before.sku !== row.sku || before.barcode !== row.barcode);
      });
      for (const row of moving) {
        await tx.productVariant.update({ where: { id: row.id }, data: { sku: `__sync__${row.id}`, barcode: null } });
      }

      for (const row of change.updates) {
        await tx.productVariant.update({
          where: { id: row.id },
          data: {
            sku: row.sku,
            barcode: row.barcode,
            colorId: row.colorId,
            sizeId: row.sizeId,
            priceOverride: row.priceOverride?.toDecimalString() ?? null,
          },
        });
      }

      for (const row of change.creates) {
        await tx.productVariant.create({
          data: {
            storeId,
            productId,
            sku: row.sku,
            barcode: row.barcode,
            colorId: row.colorId,
            sizeId: row.sizeId,
            priceOverride: row.priceOverride?.toDecimalString() ?? null,
          },
        });
      }

      const records = await tx.productVariant.findMany({
        where: { storeId, productId },
        orderBy: { createdAt: 'asc' },
        ...withProductCurrency,
      });
      return records.map((record) => ProductVariantMapper.toDomain(record, record.product.currencyCode));
    });
  }
}

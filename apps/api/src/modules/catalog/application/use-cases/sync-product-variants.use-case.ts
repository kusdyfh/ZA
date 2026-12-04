import { Inject, Injectable } from '@nestjs/common';
import type { ApiErrorDetail } from '@za/types';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { PRODUCT_REPOSITORY, type ProductRepository } from '../../domain/repositories/product.repository';
import {
  PRODUCT_VARIANT_REPOSITORY,
  type ProductVariantRepository,
} from '../../domain/repositories/product-variant.repository';
import {
  PRODUCT_VARIANT_SET_REPOSITORY,
  type ProductVariantSetRepository,
  type VariantSetChange,
  type VariantSetRow,
} from '../../domain/repositories/product-variant-set.repository';
import { COLOR_REPOSITORY, type ColorRepository } from '../../domain/repositories/color.repository';
import { SIZE_REPOSITORY, type SizeRepository } from '../../domain/repositories/size.repository';
import type { ProductVariant } from '../../domain/entities/product-variant.entity';
import { Money } from '../../domain/value-objects/money.vo';
import { ProductPolicy } from '../../domain/policies/product-policy';
import {
  ProductNotFoundError,
  VariantSetInvalidError,
} from '../../domain/errors/catalog.errors';

export interface SyncVariantInput {
  /** An existing variant of this product to keep (and update); omitted for a new one. */
  id?: string;
  sku: string;
  barcode?: string | null;
  colorId?: string | null;
  sizeId?: string | null;
  priceOverride?: number | null;
}

export interface SyncProductVariantsInput {
  productId: string;
  variants: SyncVariantInput[];
}

/** Normalized for comparisons: a SKU typed as "za-01" is the same SKU as "ZA-01" to a person. */
const sameText = (value: string) => value.trim().toLowerCase();

/**
 * Replaces a product's whole variant set in one go — the admin product
 * builder's "Variants" step. Existing variants named by `id` are updated
 * in place (their stock, reservations and order history stay attached),
 * new rows are created, and variants left out are removed.
 *
 * Everything is validated before anything is written, and every problem
 * is reported at once with the row it belongs to: a missing or repeated
 * SKU or barcode (within the set, or already used by another product), two
 * rows with the same color and size, unknown colors or sizes, a price
 * override that isn't a real price, an id from another product. An Active
 * product cannot be left without variants.
 */
@Injectable()
export class SyncProductVariantsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(PRODUCT_VARIANT_REPOSITORY) private readonly variants: ProductVariantRepository,
    @Inject(PRODUCT_VARIANT_SET_REPOSITORY) private readonly variantSets: ProductVariantSetRepository,
    @Inject(COLOR_REPOSITORY) private readonly colors: ColorRepository,
    @Inject(SIZE_REPOSITORY) private readonly sizes: SizeRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: SyncProductVariantsInput): Promise<ProductVariant[]> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const product = await this.products.findById(storeId, input.productId);
    if (!product) {
      throw new ProductNotFoundError(input.productId);
    }

    ProductPolicy.assertVariantRemovable(product, input.variants.length);

    const existing = await this.variants.listByProduct(storeId, product.id);
    const existingIds = new Set(existing.map((variant) => variant.id));
    const currency = product.price.currency;
    const issues: ApiErrorDetail[] = [];
    const report = (index: number, field: string, message: string) =>
      issues.push({ field: `variants[${index}].${field}`, message: `Row ${index + 1}: ${message}` });

    const rows: Array<VariantSetRow & { id?: string }> = input.variants.map((variant, index) => {
      const sku = variant.sku?.trim() ?? '';
      if (!sku) {
        report(index, 'sku', 'a SKU is required.');
      }

      let priceOverride: Money | null = null;
      if (variant.priceOverride !== undefined && variant.priceOverride !== null) {
        if (!Number.isFinite(variant.priceOverride) || variant.priceOverride <= 0) {
          report(index, 'priceOverride', 'a price override must be greater than zero, or left empty.');
        } else {
          priceOverride = Money.create(variant.priceOverride, currency);
        }
      }

      if (variant.id !== undefined && !existingIds.has(variant.id)) {
        report(index, 'id', 'this variant does not belong to this product.');
      }

      return {
        id: variant.id,
        sku,
        barcode: variant.barcode?.trim() || null,
        colorId: variant.colorId || null,
        sizeId: variant.sizeId || null,
        priceOverride,
      };
    });

    this.reportRepeats(rows, (row) => row.id ?? null, (index) => report(index, 'id', 'the same variant appears twice.'));
    this.reportRepeats(rows, (row) => (row.sku ? sameText(row.sku) : null), (index, row) =>
      report(index, 'sku', `the SKU "${row.sku}" is used by another row.`),
    );
    this.reportRepeats(rows, (row) => (row.barcode ? sameText(row.barcode) : null), (index, row) =>
      report(index, 'barcode', `the barcode "${row.barcode}" is used by another row.`),
    );
    this.reportRepeats(
      rows,
      (row) => `${row.colorId ?? '-'}|${row.sizeId ?? '-'}`,
      (index) => report(index, 'sizeId', 'another row has the same color and size.'),
    );

    await this.reportUnknown(rows, 'colorId', (id) => this.colors.findById(storeId, id), report);
    await this.reportUnknown(rows, 'sizeId', (id) => this.sizes.findById(storeId, id), report);

    const owners = await this.variantSets.listBySkusOrBarcodes(
      storeId,
      rows.map((row) => row.sku).filter(Boolean),
      rows.map((row) => row.barcode).filter((barcode): barcode is string => barcode !== null),
    );
    const takenElsewhere = owners.filter((owner) => owner.productId !== product.id);
    rows.forEach((row, index) => {
      if (takenElsewhere.some((owner) => row.sku && owner.sku === row.sku)) {
        report(index, 'sku', `the SKU "${row.sku}" is already used by another product.`);
      }
      if (takenElsewhere.some((owner) => row.barcode && owner.barcode === row.barcode)) {
        report(index, 'barcode', `the barcode "${row.barcode}" is already used by another product.`);
      }
    });

    if (issues.length > 0) {
      throw new VariantSetInvalidError(issues);
    }

    const keptIds = new Set(rows.map((row) => row.id).filter((id): id is string => id !== undefined));
    const change: VariantSetChange = {
      deleteIds: existing.filter((variant) => !keptIds.has(variant.id)).map((variant) => variant.id),
      updates: rows
        .filter((row): row is VariantSetRow & { id: string } => row.id !== undefined)
        .map(({ id, ...row }) => ({ id, ...row })),
      creates: rows.filter((row) => row.id === undefined).map(({ id: _id, ...row }) => row),
    };
    return this.variantSets.replaceForProduct(storeId, product.id, change);
  }

  /** Calls `onRepeat` for every row after the first that shares a (non-null) key. */
  private reportRepeats<T>(
    rows: T[],
    keyOf: (row: T) => string | null,
    onRepeat: (index: number, row: T) => void,
  ): void {
    const seen = new Set<string>();
    rows.forEach((row, index) => {
      const key = keyOf(row);
      if (key === null) return;
      if (seen.has(key)) {
        onRepeat(index, row);
      } else {
        seen.add(key);
      }
    });
  }

  private async reportUnknown(
    rows: VariantSetRow[],
    field: 'colorId' | 'sizeId',
    find: (id: string) => Promise<unknown>,
    report: (index: number, field: string, message: string) => void,
  ): Promise<void> {
    const ids = [...new Set(rows.map((row) => row[field]).filter((id): id is string => id !== null))];
    const unknown = new Set<string>();
    for (const id of ids) {
      if (!(await find(id))) {
        unknown.add(id);
      }
    }
    rows.forEach((row, index) => {
      const id = row[field];
      if (id !== null && unknown.has(id)) {
        report(index, field, field === 'colorId' ? 'this color no longer exists.' : 'this size no longer exists.');
      }
    });
  }
}

import { Inject, Injectable } from '@nestjs/common';
import type { ActorRef, ApiErrorDetail } from '@za/types';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  VARIANT_STOCK_REPOSITORY,
  type VariantStockRepository,
} from '../../domain/repositories/variant-stock.repository';
import {
  STOCK_RESERVATION_REPOSITORY,
  type StockReservationRepository,
} from '../../domain/repositories/stock-reservation.repository';
import { WAREHOUSE_REPOSITORY, type WarehouseRepository } from '../../domain/repositories/warehouse.repository';
import {
  PRODUCT_VARIANT_REPOSITORY,
  type ProductVariantRepository,
} from '../../../catalog/domain/repositories/product-variant.repository';
import { STOCK_ADJUSTMENT_REASON } from '../../domain/constants/stock-adjustment-reason.constants';
import { StockLevelsInvalidError, WarehouseNotFoundError } from '../../domain/errors/inventory.errors';
import { GetVariantStockUseCase, type VariantStockView } from './get-variant-stock.use-case';
import { ReceiveStockUseCase } from './receive-stock.use-case';
import { AdjustStockUseCase } from './adjust-stock.use-case';

export interface StockLevelView extends VariantStockView {
  variantId: string;
}

export interface GetStockLevelsInput {
  variantIds: string[];
  warehouseId?: string;
}

/** Current stock for several variants at once (the product builder shows a whole product's variants). */
@Injectable()
export class GetStockLevelsUseCase {
  constructor(private readonly getVariantStock: GetVariantStockUseCase) {}

  async execute(input: GetStockLevelsInput): Promise<StockLevelView[]> {
    const views: StockLevelView[] = [];
    for (const variantId of [...new Set(input.variantIds)]) {
      const view = await this.getVariantStock.execute({ variantId, warehouseId: input.warehouseId });
      views.push({ variantId, ...view });
    }
    return views;
  }
}

export interface SetStockLevelsInput {
  warehouseId?: string;
  /** The on-hand count each variant should have afterwards. */
  items: Array<{ variantId: string; quantity: number }>;
  note?: string | null;
  actor: ActorRef;
}

/**
 * Brings several variants to the on-hand counts an admin typed in (the
 * product builder's stock column), without bypassing the ledger: the first
 * stock for a variant is recorded as a RECEIVE, any later change as a
 * STOCKTAKE_CORRECTION adjustment — the same movements Inventory → Stock
 * records, with the same audit trail. Unchanged rows are left alone.
 *
 * Every target is checked first, and nothing is written if any is wrong:
 * not a whole number of zero or more, an unknown variant, or below what
 * customers' carts are already holding (reserved stock).
 */
@Injectable()
export class SetStockLevelsUseCase {
  constructor(
    @Inject(VARIANT_STOCK_REPOSITORY) private readonly variantStocks: VariantStockRepository,
    @Inject(STOCK_RESERVATION_REPOSITORY) private readonly reservations: StockReservationRepository,
    @Inject(WAREHOUSE_REPOSITORY) private readonly warehouses: WarehouseRepository,
    @Inject(PRODUCT_VARIANT_REPOSITORY) private readonly productVariants: ProductVariantRepository,
    private readonly receiveStock: ReceiveStockUseCase,
    private readonly adjustStock: AdjustStockUseCase,
    private readonly getStockLevels: GetStockLevelsUseCase,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: SetStockLevelsInput): Promise<StockLevelView[]> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const warehouse = input.warehouseId
      ? await this.warehouses.findById(storeId, input.warehouseId)
      : await this.warehouses.findDefault(storeId);
    if (!warehouse) {
      throw new WarehouseNotFoundError(input.warehouseId ?? 'default');
    }

    const issues: ApiErrorDetail[] = [];
    const plan: Array<{ variantId: string; current: number; target: number }> = [];
    const seen = new Set<string>();

    for (const [index, item] of input.items.entries()) {
      const field = `items[${index}].quantity`;
      if (seen.has(item.variantId)) {
        issues.push({ field: `items[${index}].variantId`, message: `Row ${index + 1}: this variant is listed twice.` });
        continue;
      }
      seen.add(item.variantId);
      if (!Number.isInteger(item.quantity) || item.quantity < 0) {
        issues.push({ field, message: `Row ${index + 1}: stock must be a whole number, 0 or more.` });
        continue;
      }
      if (!(await this.productVariants.findById(storeId, item.variantId))) {
        issues.push({ field: `items[${index}].variantId`, message: `Row ${index + 1}: this variant no longer exists.` });
        continue;
      }
      const stock = await this.variantStocks.ensureExists(item.variantId, warehouse.id);
      const reserved = await this.reservations.sumActiveQuantity(item.variantId, warehouse.id);
      if (item.quantity < reserved) {
        issues.push({
          field,
          message: `Row ${index + 1}: ${reserved} are held in customers' carts, so stock can't go below ${reserved}.`,
        });
        continue;
      }
      plan.push({ variantId: item.variantId, current: stock.quantity, target: item.quantity });
    }

    if (issues.length > 0) {
      throw new StockLevelsInvalidError(issues);
    }

    const note = input.note ?? 'Set in the product builder';
    for (const { variantId, current, target } of plan) {
      const delta = target - current;
      if (delta === 0) continue;
      if (current === 0 && delta > 0) {
        await this.receiveStock.execute({ variantId, warehouseId: warehouse.id, quantity: delta, note, actor: input.actor });
      } else {
        await this.adjustStock.execute({
          variantId,
          warehouseId: warehouse.id,
          quantity: delta,
          reason: STOCK_ADJUSTMENT_REASON.STOCKTAKE_CORRECTION,
          note,
          actor: input.actor,
        });
      }
    }

    return this.getStockLevels.execute({ variantIds: plan.map((row) => row.variantId), warehouseId: warehouse.id });
  }
}

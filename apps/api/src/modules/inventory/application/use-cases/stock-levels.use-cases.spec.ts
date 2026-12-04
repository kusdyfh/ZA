import type { ActorRef } from '@za/types';
import { GetStockLevelsUseCase, SetStockLevelsUseCase } from './stock-levels.use-cases';
import type { GetVariantStockUseCase } from './get-variant-stock.use-case';
import type { ReceiveStockUseCase } from './receive-stock.use-case';
import type { AdjustStockUseCase } from './adjust-stock.use-case';
import type { VariantStockRepository } from '../../domain/repositories/variant-stock.repository';
import type { StockReservationRepository } from '../../domain/repositories/stock-reservation.repository';
import type { WarehouseRepository } from '../../domain/repositories/warehouse.repository';
import type { ProductVariantRepository } from '../../../catalog/domain/repositories/product-variant.repository';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { StockLevelsInvalidError, WarehouseNotFoundError } from '../../domain/errors/inventory.errors';

const actor = { id: 'admin-1', type: 'ADMIN' } as unknown as ActorRef;
const storeContext = { getCurrentStoreId: jest.fn().mockResolvedValue('store-1') } as unknown as StoreContext;

describe('GetStockLevelsUseCase', () => {
  it('returns one view per distinct variant', async () => {
    const getVariantStock = {
      execute: jest.fn().mockResolvedValue({ quantity: 3, available: 2, lowStockThreshold: null, isLowStock: false }),
    };
    const useCase = new GetStockLevelsUseCase(getVariantStock as unknown as GetVariantStockUseCase);

    const views = await useCase.execute({ variantIds: ['a', 'b', 'a'] });

    expect(views.map((view) => view.variantId)).toEqual(['a', 'b']);
    expect(views[0]).toMatchObject({ quantity: 3, available: 2 });
  });
});

describe('SetStockLevelsUseCase', () => {
  /** On hand and reserved per variant, before the call. */
  const stock: Record<string, { quantity: number; reserved: number }> = {};
  let receive: { execute: jest.Mock };
  let adjust: { execute: jest.Mock };
  let warehouses: Pick<jest.Mocked<WarehouseRepository>, 'findById' | 'findDefault'>;
  let useCase: SetStockLevelsUseCase;

  beforeEach(() => {
    Object.assign(stock, {
      fresh: { quantity: 0, reserved: 0 },
      stocked: { quantity: 10, reserved: 0 },
      held: { quantity: 5, reserved: 3 },
    });
    receive = { execute: jest.fn() };
    adjust = { execute: jest.fn() };
    warehouses = {
      findById: jest.fn(),
      findDefault: jest.fn().mockResolvedValue({ id: 'wh-1' }),
    };
    useCase = new SetStockLevelsUseCase(
      {
        ensureExists: jest.fn((variantId: string) => Promise.resolve({ quantity: stock[variantId]!.quantity })),
      } as unknown as VariantStockRepository,
      {
        sumActiveQuantity: jest.fn((variantId: string) => Promise.resolve(stock[variantId]!.reserved)),
      } as unknown as StockReservationRepository,
      warehouses as unknown as WarehouseRepository,
      {
        findById: jest.fn((_store: string, id: string) => Promise.resolve(stock[id] ? { id } : null)),
      } as unknown as ProductVariantRepository,
      receive as unknown as ReceiveStockUseCase,
      adjust as unknown as AdjustStockUseCase,
      { execute: jest.fn().mockResolvedValue([]) } as unknown as GetStockLevelsUseCase,
      storeContext,
    );
  });

  it('records a first count as a receipt and a change as a stocktake correction, leaving equal rows alone', async () => {
    await useCase.execute({
      actor,
      items: [
        { variantId: 'fresh', quantity: 12 },
        { variantId: 'stocked', quantity: 7 },
        { variantId: 'held', quantity: 5 },
      ],
    });

    expect(receive.execute).toHaveBeenCalledTimes(1);
    expect(receive.execute).toHaveBeenCalledWith(
      expect.objectContaining({ variantId: 'fresh', warehouseId: 'wh-1', quantity: 12 }),
    );
    expect(adjust.execute).toHaveBeenCalledTimes(1);
    expect(adjust.execute).toHaveBeenCalledWith(
      expect.objectContaining({ variantId: 'stocked', quantity: -3, reason: 'STOCKTAKE_CORRECTION' }),
    );
  });

  it('checks every row first and writes nothing when any is wrong', async () => {
    let error: unknown;
    try {
      await useCase.execute({
        actor,
        items: [
          { variantId: 'fresh', quantity: -1 },
          { variantId: 'stocked', quantity: 4 },
          { variantId: 'held', quantity: 2 },
          { variantId: 'ghost', quantity: 1 },
          { variantId: 'stocked', quantity: 9 },
        ],
      });
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(StockLevelsInvalidError);
    const messages = (error as StockLevelsInvalidError).details?.map((detail) => detail.message);
    expect(messages).toEqual([
      'Row 1: stock must be a whole number, 0 or more.',
      "Row 3: 3 are held in customers' carts, so stock can't go below 3.",
      'Row 4: this variant no longer exists.',
      'Row 5: this variant is listed twice.',
    ]);
    expect(receive.execute).not.toHaveBeenCalled();
    expect(adjust.execute).not.toHaveBeenCalled();
  });

  it('needs a warehouse', async () => {
    warehouses.findDefault.mockResolvedValue(null);
    await expect(useCase.execute({ actor, items: [] })).rejects.toThrow(WarehouseNotFoundError);
  });
});

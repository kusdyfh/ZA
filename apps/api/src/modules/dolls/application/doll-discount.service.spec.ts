import {
  DEFAULT_DOLL_SETTINGS,
  normalizeDollSettings,
  type DollSettings,
} from '@za/shared';
import type { ProductPlacementValue } from '../../catalog/domain/constants/product-placement.constants';
import type { Product } from '../../catalog/domain/entities/product.entity';
import { DollDiscountService, type PricedLine } from './doll-discount.service';
import type { DollSettingsService } from './doll-settings.service';

const line = (
  unitPrice: number,
  quantity: number,
  placements: ProductPlacementValue[] = [],
): PricedLine => ({
  product: { placements } as unknown as Product,
  unitPrice,
  quantity,
});

describe('DollDiscountService', () => {
  let get: jest.Mock;
  let discount: DollDiscountService;

  const settle = (settings: DollSettings) =>
    get.mockResolvedValue({ settings, updatedAt: null });

  beforeEach(() => {
    get = jest.fn();
    discount = new DollDiscountService({
      get,
    } as unknown as DollSettingsService);
    settle(
      normalizeDollSettings({
        discount: { enabled: true, kind: 'amount', value: 5_000 },
      }),
    );
  });

  it('knows a doll by her place in the homepage cabinet', async () => {
    expect(
      await discount.on([
        line(60_000, 1, ['TEN_PRODUCTS_SHOWCASE', 'DOLL_DRESS_UP']),
        line(25_000, 2, ['TEN_PRODUCTS_SHOWCASE', 'DOLL_CABINET']),
      ]),
    ).toEqual({ total: 5_000, perLine: [0, 5_000], scrubsWithoutDoll: 0 });
  });

  it('counts the scrubs another doll would cost less with', async () => {
    const { scrubsWithoutDoll } = await discount.on([
      line(60_000, 3),
      line(25_000, 1, ['DOLL_CABINET']),
    ]);
    expect(scrubsWithoutDoll).toBe(2);
  });

  it("doesn't read the settings for a cart without a doll", async () => {
    expect(await discount.on([line(60_000, 1), line(45_000, 2)])).toEqual({
      total: 0,
      perLine: [0, 0],
      scrubsWithoutDoll: 3,
    });
    expect(await discount.on([])).toEqual({
      total: 0,
      perLine: [],
      scrubsWithoutDoll: 0,
    });
    expect(get).not.toHaveBeenCalled();
  });

  it('takes nothing off until staff set a discount', async () => {
    settle(DEFAULT_DOLL_SETTINGS);
    expect(
      await discount.on([line(60_000, 1), line(25_000, 1, ['DOLL_CABINET'])]),
    ).toEqual({ total: 0, perLine: [0, 0], scrubsWithoutDoll: 0 });
  });
});

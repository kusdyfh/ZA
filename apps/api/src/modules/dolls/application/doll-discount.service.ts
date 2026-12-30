import { Injectable } from '@nestjs/common';
import { dollSavings } from '@za/shared';
import { PRODUCT_PLACEMENT } from '../../catalog/domain/constants/product-placement.constants';
import type { Product } from '../../catalog/domain/entities/product.entity';
import { DollSettingsService } from './doll-settings.service';

/** A line of a cart or an order, with the price of one before any discount. */
export interface PricedLine {
  product: Pick<Product, 'placements'>;
  unitPrice: number;
  quantity: number;
}

export interface DollDiscountResult {
  total: number;
  /** What comes off each line, in the order they were given. */
  perLine: number[];
  /** Scrubs without a doll yet: as many more dolls would cost less. */
  scrubsWithoutDoll: number;
}

/**
 * What a cart's dolls cost less for the scrubs bought with them. The cart and
 * both ways of ordering ask here, so what a customer is shown is what she
 * pays.
 */
@Injectable()
export class DollDiscountService {
  constructor(private readonly dollSettings: DollSettingsService) {}

  async on(lines: readonly PricedLine[]): Promise<DollDiscountResult> {
    const priced = lines.map(({ product, unitPrice, quantity }) => ({
      isDoll: product.placements.includes(PRODUCT_PLACEMENT.DOLL_CABINET),
      unitPrice,
      quantity,
    }));
    const count = (isDoll: boolean) =>
      priced.reduce(
        (sum, line) => sum + (line.isDoll === isDoll ? line.quantity : 0),
        0,
      );
    const scrubsWithoutDoll = Math.max(0, count(false) - count(true));
    // Most carts hold no doll, and needn't ask for the settings.
    if (!priced.some((line) => line.isDoll)) {
      return { total: 0, perLine: priced.map(() => 0), scrubsWithoutDoll };
    }
    const { settings } = await this.dollSettings.get();
    const perLine = dollSavings(priced, settings.discount);
    const total = perLine.reduce((sum, saving) => sum + saving, 0);
    return {
      total: Math.round(total * 100) / 100,
      perLine,
      scrubsWithoutDoll,
    };
  }
}

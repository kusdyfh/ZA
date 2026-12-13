import { Inject, Injectable } from '@nestjs/common';
import type { ShippingMethod } from '../../domain/entities/shipping-method.entity';
import {
  SHIPPING_METHOD_REPOSITORY,
  type ShippingMethodRepository,
} from '../../domain/repositories/shipping-method.repository';
import {
  SHIPPING_RATE_REPOSITORY,
  type ShippingRateRepository,
} from '../../domain/repositories/shipping-rate.repository';

/** The delivery method a store with none gets when it sets its first zone fee (Shipping → Methods can rename it). */
export const DEFAULT_DELIVERY_METHOD = {
  name: 'Standard Delivery',
  minDays: 2,
  maxDays: 5,
} as const;

export interface ZoneDeliveryFee {
  fee: number;
  /** Orders at or above this (after discounts) ship free; null or left out for never. */
  freeShippingThreshold?: number | null;
}

/**
 * Sets a zone's delivery fee straight from the zone form, so a store that
 * thinks "this governorate costs X" never has to set up methods and rates
 * first (with none, every checkout is refused).
 *
 * The fee goes on the zone's rate for the store's main delivery method: the
 * first active one in name order, which is the one the checkout asks first
 * (the storefront walks the active methods in the API's order). With no active
 * method, the first one is switched back on, since a store with none can't
 * take a single order; with none at all, "Standard Delivery" is created.
 */
@Injectable()
export class ZoneDeliveryFeeService {
  constructor(
    @Inject(SHIPPING_METHOD_REPOSITORY)
    private readonly methods: ShippingMethodRepository,
    @Inject(SHIPPING_RATE_REPOSITORY)
    private readonly rates: ShippingRateRepository,
  ) {}

  async setFee(
    storeId: string,
    zoneId: string,
    input: ZoneDeliveryFee,
  ): Promise<void> {
    const method = await this.mainMethod(storeId);
    await this.rates.upsert({
      storeId,
      zoneId,
      methodId: method.id,
      fee: input.fee,
      freeShippingThreshold: input.freeShippingThreshold ?? null,
      isActive: true,
    });
  }

  private async mainMethod(storeId: string): Promise<ShippingMethod> {
    const methods = await this.methods.list(storeId);
    const active = methods.find((method) => method.isActive);
    if (active) return active;
    const first = methods[0];
    if (first)
      return this.methods.update(storeId, first.id, { isActive: true });
    return this.methods.create({ storeId, ...DEFAULT_DELIVERY_METHOD });
  }
}

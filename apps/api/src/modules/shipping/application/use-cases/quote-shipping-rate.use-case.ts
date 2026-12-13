import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  SHIPPING_ZONE_REPOSITORY,
  type ShippingZoneRepository,
} from '../../domain/repositories/shipping-zone.repository';
import {
  SHIPPING_RATE_REPOSITORY,
  type ShippingRateRepository,
} from '../../domain/repositories/shipping-rate.repository';
import {
  SHIPPING_METHOD_REPOSITORY,
  type ShippingMethodRepository,
} from '../../domain/repositories/shipping-method.repository';
import {
  UnsupportedDeliveryRegionError,
  ShippingRateNotFoundError,
} from '../../domain/errors/shipping.errors';

export interface QuoteShippingRateInput {
  governorate: string;
  methodId: string;
  subtotal: number;
  discountTotal: number;
}

export interface QuoteShippingRateResult {
  fee: number;
  zoneId: string;
  estimatedDays: { min: number; max: number } | null;
}

/**
 * Replaces `OrderPolicy.STANDARD_SHIPPING_FEE` (ADR 0027) — resolves the
 * zone from the shipping governorate (matched by name, however the zone
 * spells it — see `isSameGovernorate` in @za/shared; not geocoding), then
 * the rate for that (zone, method) pair, then applies the free-shipping
 * threshold against the *discounted* subtotal. A governorate
 * can sit in more than one active zone; the first one (oldest) with an
 * active rate for the chosen method is used, so a zone without that method
 * never blocks delivery there. Called from
 * checkout **before** `PlaceOrderUseCase`/`InitiateCardCheckoutUseCase` run
 * at all — "checkout blocks addresses outside supported delivery regions...
 * before proceeding" (docs/product/11-SHIPPING.md).
 */
@Injectable()
export class QuoteShippingRateUseCase {
  constructor(
    @Inject(SHIPPING_ZONE_REPOSITORY)
    private readonly zones: ShippingZoneRepository,
    @Inject(SHIPPING_RATE_REPOSITORY)
    private readonly rates: ShippingRateRepository,
    @Inject(SHIPPING_METHOD_REPOSITORY)
    private readonly methods: ShippingMethodRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(
    input: QuoteShippingRateInput,
  ): Promise<QuoteShippingRateResult> {
    const storeId = await this.storeContext.getCurrentStoreId();

    const zones = await this.zones.listByGovernorate(
      storeId,
      input.governorate,
    );
    if (zones.length === 0) {
      throw new UnsupportedDeliveryRegionError(input.governorate);
    }

    let zone = zones[0]!;
    let rate = null;
    for (const candidate of zones) {
      const found = await this.rates.findByZoneAndMethod(
        storeId,
        candidate.id,
        input.methodId,
      );
      if (found?.isActive) {
        zone = candidate;
        rate = found;
        break;
      }
    }
    if (!rate) {
      throw new ShippingRateNotFoundError();
    }

    const method = await this.methods.findById(storeId, input.methodId);
    const netSubtotal = input.subtotal - input.discountTotal;
    const fee = rate.computeFee(netSubtotal);

    return {
      fee,
      zoneId: zone.id,
      estimatedDays: method
        ? { min: method.minDays, max: method.maxDays }
        : null,
    };
  }
}

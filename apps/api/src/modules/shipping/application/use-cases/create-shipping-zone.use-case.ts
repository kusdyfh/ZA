import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { ShippingZone } from '../../domain/entities/shipping-zone.entity';
import {
  SHIPPING_ZONE_REPOSITORY,
  type ShippingZoneRepository,
} from '../../domain/repositories/shipping-zone.repository';
import { ZoneGovernoratesRequiredError } from '../../domain/errors/shipping.errors';
import { ZoneDeliveryFeeService } from '../services/zone-delivery-fee.service';

export interface CreateShippingZoneInput {
  name: string;
  governorates: string[];
  /** The zone's delivery fee; when given, the zone can take orders right away. */
  fee?: number;
  freeShippingThreshold?: number | null;
}

@Injectable()
export class CreateShippingZoneUseCase {
  constructor(
    @Inject(SHIPPING_ZONE_REPOSITORY)
    private readonly zones: ShippingZoneRepository,
    private readonly deliveryFee: ZoneDeliveryFeeService,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: CreateShippingZoneInput): Promise<ShippingZone> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const governorates = ShippingZone.normalizeGovernorates(input.governorates);
    if (governorates.length === 0) {
      throw new ZoneGovernoratesRequiredError();
    }
    const zone = await this.zones.create({
      storeId,
      name: input.name,
      governorates,
    });
    if (input.fee !== undefined) {
      await this.deliveryFee.setFee(storeId, zone.id, {
        fee: input.fee,
        freeShippingThreshold: input.freeShippingThreshold,
      });
    }
    return zone;
  }
}

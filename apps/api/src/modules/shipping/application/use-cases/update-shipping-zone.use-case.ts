import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { ShippingZone } from '../../domain/entities/shipping-zone.entity';
import {
  SHIPPING_ZONE_REPOSITORY,
  type ShippingZoneRepository,
  type UpdateShippingZoneData,
} from '../../domain/repositories/shipping-zone.repository';
import { ZoneGovernoratesRequiredError } from '../../domain/errors/shipping.errors';
import { ZoneDeliveryFeeService } from '../services/zone-delivery-fee.service';

export interface UpdateShippingZoneInput extends UpdateShippingZoneData {
  zoneId: string;
  /** The zone's delivery fee; left out, the zone's rates stay as they are. */
  fee?: number;
  /** Goes with `fee`: left out or null when a fee is given, the zone has no free-shipping threshold. */
  freeShippingThreshold?: number | null;
}

@Injectable()
export class UpdateShippingZoneUseCase {
  constructor(
    @Inject(SHIPPING_ZONE_REPOSITORY)
    private readonly zones: ShippingZoneRepository,
    private readonly deliveryFee: ZoneDeliveryFeeService,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: UpdateShippingZoneInput): Promise<ShippingZone> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const { zoneId, fee, freeShippingThreshold, ...data } = input;
    if (data.governorates !== undefined) {
      data.governorates = ShippingZone.normalizeGovernorates(data.governorates);
      if (data.governorates.length === 0) {
        throw new ZoneGovernoratesRequiredError();
      }
    }
    const zone = await this.zones.update(storeId, zoneId, data);
    if (fee !== undefined) {
      await this.deliveryFee.setFee(storeId, zone.id, {
        fee,
        freeShippingThreshold,
      });
    }
    return zone;
  }
}

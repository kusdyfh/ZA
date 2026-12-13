import { UpdateShippingZoneUseCase } from './update-shipping-zone.use-case';
import type { ShippingZoneRepository } from '../../domain/repositories/shipping-zone.repository';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { ShippingZone } from '../../domain/entities/shipping-zone.entity';
import type { ZoneDeliveryFeeService } from '../services/zone-delivery-fee.service';

function buildZone(): ShippingZone {
  return ShippingZone.reconstitute({
    id: 'zone-1',
    storeId: 'store-1',
    name: 'North',
    governorates: ['Dohuk'],
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

describe('UpdateShippingZoneUseCase', () => {
  let zones: Pick<jest.Mocked<ShippingZoneRepository>, 'update'>;
  let deliveryFee: Pick<jest.Mocked<ZoneDeliveryFeeService>, 'setFee'>;
  let useCase: UpdateShippingZoneUseCase;

  beforeEach(() => {
    zones = { update: jest.fn().mockResolvedValue(buildZone()) };
    deliveryFee = { setFee: jest.fn() };
    const storeContext = {
      getCurrentStoreId: jest.fn().mockResolvedValue('store-1'),
    } as unknown as StoreContext;
    useCase = new UpdateShippingZoneUseCase(
      zones as unknown as ShippingZoneRepository,
      deliveryFee as unknown as ZoneDeliveryFeeService,
      storeContext,
    );
  });

  it('normalizes the governorates and sets the fee', async () => {
    await useCase.execute({
      zoneId: 'zone-1',
      governorates: ['Duhok', 'دهوك'],
      fee: 7000,
    });

    expect(zones.update).toHaveBeenCalledWith('store-1', 'zone-1', {
      governorates: ['Dohuk'],
    });
    expect(deliveryFee.setFee).toHaveBeenCalledWith('store-1', 'zone-1', {
      fee: 7000,
      freeShippingThreshold: undefined,
    });
  });

  it('leaves the governorates and rates alone when the form only renames the zone', async () => {
    await useCase.execute({ zoneId: 'zone-1', name: 'Kurdistan' });

    expect(zones.update).toHaveBeenCalledWith('store-1', 'zone-1', {
      name: 'Kurdistan',
    });
    expect(deliveryFee.setFee).not.toHaveBeenCalled();
  });
});

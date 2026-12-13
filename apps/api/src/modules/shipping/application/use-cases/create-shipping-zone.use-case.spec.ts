import { CreateShippingZoneUseCase } from './create-shipping-zone.use-case';
import type { ShippingZoneRepository } from '../../domain/repositories/shipping-zone.repository';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { ShippingZone } from '../../domain/entities/shipping-zone.entity';
import type { ZoneDeliveryFeeService } from '../services/zone-delivery-fee.service';
import { ZoneGovernoratesRequiredError } from '../../domain/errors/shipping.errors';

function buildZone(): ShippingZone {
  return ShippingZone.reconstitute({
    id: 'zone-1',
    storeId: 'store-1',
    name: 'Central Iraq',
    governorates: ['Baghdad', 'Babil'],
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

describe('CreateShippingZoneUseCase', () => {
  let zones: jest.Mocked<ShippingZoneRepository>;
  let deliveryFee: Pick<jest.Mocked<ZoneDeliveryFeeService>, 'setFee'>;
  let storeContext: StoreContext;
  let useCase: CreateShippingZoneUseCase;

  beforeEach(() => {
    zones = {
      create: jest.fn(),
      update: jest.fn(),
      findById: jest.fn(),
      findByGovernorate: jest.fn(),
      listByGovernorate: jest.fn(),
      list: jest.fn(),
    };
    deliveryFee = { setFee: jest.fn() };
    storeContext = {
      getCurrentStoreId: jest.fn().mockResolvedValue('store-1'),
    } as unknown as StoreContext;
    zones.create.mockResolvedValue(buildZone());

    useCase = new CreateShippingZoneUseCase(
      zones,
      deliveryFee as unknown as ZoneDeliveryFeeService,
      storeContext,
    );
  });

  it('creates a zone scoped to the current store', async () => {
    const result = await useCase.execute({
      name: 'Central Iraq',
      governorates: ['Baghdad', 'Babil'],
    });

    expect(zones.create).toHaveBeenCalledWith({
      storeId: 'store-1',
      name: 'Central Iraq',
      governorates: ['Baghdad', 'Babil'],
    });
    expect(result).toBeInstanceOf(ShippingZone);
    expect(deliveryFee.setFee).not.toHaveBeenCalled();
  });

  it('saves Arabic or other spellings under the names the checkout sends', async () => {
    await useCase.execute({
      name: 'North',
      governorates: ['دهوك', 'Salah al-Din', 'Diwaniya'],
    });

    expect(zones.create).toHaveBeenCalledWith(
      expect.objectContaining({
        governorates: ['Dohuk', 'Saladin', 'Diwaniyah'],
      }),
    );
  });

  it('sets the delivery fee when the form gives one, so the zone takes orders right away', async () => {
    await useCase.execute({
      name: 'Central Iraq',
      governorates: ['Baghdad'],
      fee: 5000,
      freeShippingThreshold: 100000,
    });

    expect(deliveryFee.setFee).toHaveBeenCalledWith('store-1', 'zone-1', {
      fee: 5000,
      freeShippingThreshold: 100000,
    });
  });

  it('refuses a zone whose governorates are all blank', async () => {
    await expect(
      useCase.execute({ name: 'Empty', governorates: [' ', ''] }),
    ).rejects.toThrow(ZoneGovernoratesRequiredError);
    expect(zones.create).not.toHaveBeenCalled();
  });
});

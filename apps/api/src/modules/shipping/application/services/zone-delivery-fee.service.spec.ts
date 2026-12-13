import {
  DEFAULT_DELIVERY_METHOD,
  ZoneDeliveryFeeService,
} from './zone-delivery-fee.service';
import type { ShippingMethodRepository } from '../../domain/repositories/shipping-method.repository';
import type { ShippingRateRepository } from '../../domain/repositories/shipping-rate.repository';
import { ShippingMethod } from '../../domain/entities/shipping-method.entity';

function method(id: string, name: string, isActive: boolean): ShippingMethod {
  return ShippingMethod.reconstitute({
    id,
    storeId: 'store-1',
    name,
    minDays: 1,
    maxDays: 3,
    isActive,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

describe('ZoneDeliveryFeeService', () => {
  let methods: jest.Mocked<ShippingMethodRepository>;
  let rates: Pick<jest.Mocked<ShippingRateRepository>, 'upsert'>;
  let service: ZoneDeliveryFeeService;

  beforeEach(() => {
    methods = {
      create: jest
        .fn()
        .mockResolvedValue(method('m-new', DEFAULT_DELIVERY_METHOD.name, true)),
      update: jest
        .fn()
        .mockImplementation((_storeId: string, id: string) =>
          Promise.resolve(method(id, 'Reactivated', true)),
        ),
      findById: jest.fn(),
      list: jest.fn(),
    };
    rates = { upsert: jest.fn() };
    service = new ZoneDeliveryFeeService(
      methods,
      rates as unknown as ShippingRateRepository,
    );
  });

  it('puts the fee on the first active method, the one the checkout asks first', async () => {
    methods.list.mockResolvedValue([
      method('m-express', 'Express', false),
      method('m-standard', 'Standard', true),
    ]);

    await service.setFee('store-1', 'zone-1', {
      fee: 5000,
      freeShippingThreshold: 100000,
    });

    expect(rates.upsert).toHaveBeenCalledWith({
      storeId: 'store-1',
      zoneId: 'zone-1',
      methodId: 'm-standard',
      fee: 5000,
      freeShippingThreshold: 100000,
      isActive: true,
    });
    expect(methods.create).not.toHaveBeenCalled();
    expect(methods.update).not.toHaveBeenCalled();
  });

  it('creates "Standard Delivery" when the store has no delivery method at all', async () => {
    methods.list.mockResolvedValue([]);

    await service.setFee('store-1', 'zone-1', { fee: 0 });

    expect(methods.create).toHaveBeenCalledWith({
      storeId: 'store-1',
      ...DEFAULT_DELIVERY_METHOD,
    });
    expect(rates.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        methodId: 'm-new',
        fee: 0,
        freeShippingThreshold: null,
      }),
    );
  });

  it('switches the first method back on when every method is off (no order could be placed)', async () => {
    methods.list.mockResolvedValue([method('m-old', 'Courier', false)]);

    await service.setFee('store-1', 'zone-1', { fee: 4000 });

    expect(methods.update).toHaveBeenCalledWith('store-1', 'm-old', {
      isActive: true,
    });
    expect(methods.create).not.toHaveBeenCalled();
    expect(rates.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ methodId: 'm-old' }),
    );
  });
});

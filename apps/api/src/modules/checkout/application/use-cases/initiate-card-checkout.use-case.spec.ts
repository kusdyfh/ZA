import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import type { Product } from '../../../catalog/domain/entities/product.entity';
import type { ProductVariant } from '../../../catalog/domain/entities/product-variant.entity';
import type { ProductRepository } from '../../../catalog/domain/repositories/product.repository';
import type { ProductVariantRepository } from '../../../catalog/domain/repositories/product-variant.repository';
import { Money } from '../../../catalog/domain/value-objects/money.vo';
import type { DollDiscountService } from '../../../dolls/application/doll-discount.service';
import type { CreateStockReservationUseCase } from '../../../inventory/application/use-cases/create-stock-reservation.use-case';
import type { ReleaseStockReservationUseCase } from '../../../inventory/application/use-cases/release-stock-reservation.use-case';
import type { PaymentProviderRegistry } from '../../../payments/domain/ports/payment-provider.port';
import type { PaymentSessionRepository } from '../../../payments/domain/repositories/payment-session.repository';
import type { QuoteShippingRateUseCase } from '../../../shipping/application/use-cases/quote-shipping-rate.use-case';
import type { CartRepository } from '../../domain/repositories/cart.repository';
import { InitiateCardCheckoutUseCase } from './initiate-card-checkout.use-case';

const PRICES: Record<string, number> = { scrub: 60000, doll: 25000 };

/** A paid order is written later from what is captured here, so both must hold the discounted total. */
describe('InitiateCardCheckoutUseCase', () => {
  it('asks the bank for the total with the doll discount taken off, and keeps it for the order', async () => {
    const createSession = jest
      .fn()
      .mockResolvedValue({ checkoutUrl: 'https://pay.test/session' });
    const savePending = jest.fn().mockResolvedValue({ id: 'session-1' });
    const quote = jest.fn().mockResolvedValue({ fee: 5000 });
    const discountOn = jest
      .fn()
      .mockResolvedValue({ total: 7000, perLine: [0, 7000] });
    const useCase = new InitiateCardCheckoutUseCase(
      {
        findOrCreateByToken: () =>
          Promise.resolve({
            id: 'cart-1',
            isEmpty: false,
            items: [
              { variantId: 'scrub', quantity: 1 },
              { variantId: 'doll', quantity: 2 },
            ],
          }),
      } as unknown as CartRepository,
      {
        findById: (_storeId: string, id: string) =>
          Promise.resolve({
            id,
            productId: id,
            sku: id,
            priceOverride: null,
          } as unknown as ProductVariant),
      } as unknown as ProductVariantRepository,
      {
        findById: (_storeId: string, id: string) =>
          Promise.resolve({
            id,
            name: id,
            price: Money.create(PRICES[id]!, 'IQD'),
            discountPrice: null,
          } as unknown as Product),
      } as unknown as ProductRepository,
      { create: savePending } as unknown as PaymentSessionRepository,
      { get: () => ({ createSession }) } as unknown as PaymentProviderRegistry,
      {
        execute: () => Promise.resolve({ id: 'reservation-1' }),
      } as unknown as CreateStockReservationUseCase,
      { execute: jest.fn() } as unknown as ReleaseStockReservationUseCase,
      { execute: quote } as unknown as QuoteShippingRateUseCase,
      {
        getCurrentStoreId: () => Promise.resolve('store-1'),
      } as unknown as StoreContext,
      { on: discountOn } as unknown as DollDiscountService,
    );

    await useCase.execute({
      guestToken: 'guest-token-abc',
      customerName: 'Demo Customer',
      customerEmail: 'demo@example.com',
      customerPhone: '+9647700000000',
      shippingFullName: 'Demo Customer',
      shippingPhone: '+9647700000000',
      shippingLine1: '123 Al-Rasheed Street',
      shippingCity: 'Baghdad',
      shippingGovernorate: 'Baghdad',
      shippingCountry: 'Iraq',
      shippingMethodId: 'method-1',
      greetingCardMessage: ' مبروك التخرج ',
      successUrl: 'https://store.test/paid',
      cancelUrl: 'https://store.test/cart',
    });

    expect(discountOn).toHaveBeenCalledWith([
      expect.objectContaining({ unitPrice: 60000, quantity: 1 }),
      expect.objectContaining({ unitPrice: 25000, quantity: 2 }),
    ]);
    expect(quote).toHaveBeenCalledWith(
      expect.objectContaining({ subtotal: 110000, discountTotal: 7000 }),
    );
    expect(savePending).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 108000,
        pendingOrderSnapshot: expect.objectContaining({
          subtotal: 110000,
          discountTotal: 7000,
          total: 108000,
          greetingCardMessage: 'مبروك التخرج',
        }) as unknown,
      }),
    );
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 108000 }),
    );
  });
});

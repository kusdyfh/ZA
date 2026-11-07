import { getProductPricing } from './pricing';

describe('getProductPricing', () => {
  it('shows the base price when there is no discount', () => {
    expect(
      getProductPricing({ price: '60000.00', discountPrice: null }),
    ).toEqual({ price: 60000, compareAtPrice: null });
  });

  it('shows the discount, with the base price struck through, when it is lower', () => {
    expect(
      getProductPricing({ price: '80000.00', discountPrice: '60000.00' }),
    ).toEqual({ price: 60000, compareAtPrice: 80000 });
  });

  it('never prices a product at nothing because of a zero discount', () => {
    expect(
      getProductPricing({ price: '60000.00', discountPrice: '0.00' }),
    ).toEqual({ price: 60000, compareAtPrice: null });
    expect(
      getProductPricing({ price: '60000.00', discountPrice: '0' }).price,
    ).toBe(60000);
  });

  it('ignores a discount that is not lower than the price', () => {
    expect(
      getProductPricing({ price: '60000.00', discountPrice: '60000.00' })
        .compareAtPrice,
    ).toBeNull();
    expect(
      getProductPricing({ price: '60000.00', discountPrice: '70000.00' }).price,
    ).toBe(60000);
  });
});

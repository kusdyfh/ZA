import { authQuery, CHECKOUT_SIGN_IN_PATH, safeReturnPath } from './return-to';

describe('safeReturnPath', () => {
  it('keeps paths on this site', () => {
    expect(safeReturnPath('/cart')).toBe('/cart');
    expect(safeReturnPath('/products/zayra-scrub?color=pink')).toBe('/products/zayra-scrub?color=pink');
  });

  it('falls back for anything that could leave the site', () => {
    for (const unsafe of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '', null, undefined]) {
      expect(safeReturnPath(unsafe)).toBe('/account');
    }
    expect(safeReturnPath('//evil.example', '/cart')).toBe('/cart');
  });
});

describe('authQuery', () => {
  it('carries the return path and reason between sign-in and register', () => {
    expect(authQuery('/cart', 'checkout')).toBe('?redirect=%2Fcart&reason=checkout');
    expect(authQuery(null, null)).toBe('');
  });

  it('sends checkout sign-ins back to the cart', () => {
    expect(CHECKOUT_SIGN_IN_PATH).toBe(`/login${authQuery('/cart', 'checkout')}`);
  });
});

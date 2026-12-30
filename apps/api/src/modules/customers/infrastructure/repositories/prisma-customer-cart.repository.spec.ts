import { photoOf } from './prisma-customer-cart.repository';

describe('photoOf', () => {
  const navy = { url: 'navy.png', colorId: 'navy' };
  const shared = { url: 'shared.png', colorId: null };

  it("prefers the piece's own color, then a shared photo, then any", () => {
    expect(photoOf([shared, navy], 'navy')).toBe('navy.png');
    expect(photoOf([navy, shared], 'pink')).toBe('shared.png');
    expect(photoOf([navy], 'pink')).toBe('navy.png');
    expect(photoOf([], 'pink')).toBeNull();
  });
});

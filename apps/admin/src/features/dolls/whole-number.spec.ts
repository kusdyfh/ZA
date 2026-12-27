import { parseWholeNumber } from './whole-number';

describe('parseWholeNumber', () => {
  it.each([
    ['5000', 5000],
    [' 5,000 ', 5000],
    ['٥٠٠٠', 5000],
    ['۵۰۰۰', 5000],
    ['٥٬٠٠٠', 5000],
    ['1,250,000', 1_250_000],
    ['0', 0],
  ])('reads %s', (text, number) => {
    expect(parseWholeNumber(text)).toBe(number);
  });

  it.each(['', ' ', '12.5', '5,5', '-5', '5 000', 'خمسة', '1e3'])(
    'reads nothing in "%s"',
    (text) => {
      expect(parseWholeNumber(text)).toBeNaN();
    },
  );
});

import { z } from 'zod';
import { amountToFormValue, optionalAmount } from './optional-amount';

const schema = z.object({ discountPrice: optionalAmount });

describe('optionalAmount', () => {
  it('reads an empty input as no value, not as 0', () => {
    expect(schema.parse({ discountPrice: '' }).discountPrice).toBeUndefined();
    expect(schema.parse({ discountPrice: '   ' }).discountPrice).toBeUndefined();
    expect(schema.parse({}).discountPrice).toBeUndefined();
    expect(schema.parse({ discountPrice: null }).discountPrice).toBeUndefined();
    expect(schema.parse({ discountPrice: Number.NaN }).discountPrice).toBeUndefined();
  });

  it('reads an entered amount as a number', () => {
    expect(schema.parse({ discountPrice: '45000' }).discountPrice).toBe(45000);
    expect(schema.parse({ discountPrice: '45000.5' }).discountPrice).toBe(45000.5);
    expect(schema.parse({ discountPrice: 45000 }).discountPrice).toBe(45000);
  });

  it('rejects zero and negative amounts', () => {
    expect(schema.safeParse({ discountPrice: '0' }).success).toBe(false);
    expect(schema.safeParse({ discountPrice: 0 }).success).toBe(false);
    expect(schema.safeParse({ discountPrice: '-5' }).success).toBe(false);
  });

  it('rejects text that is not a number', () => {
    expect(schema.safeParse({ discountPrice: 'abc' }).success).toBe(false);
  });
});

describe('amountToFormValue', () => {
  it('turns the API decimal string into a number', () => {
    expect(amountToFormValue('60000.00')).toBe(60000);
  });

  it('shows nothing for no value or a stored zero', () => {
    expect(amountToFormValue(null)).toBeUndefined();
    expect(amountToFormValue(undefined)).toBeUndefined();
    expect(amountToFormValue('0.00')).toBeUndefined();
  });
});

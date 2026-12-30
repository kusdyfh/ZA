import { act, renderHook } from '@testing-library/react';
import {
  cleanGreetingCardMessage,
  GREETING_CARD_MESSAGE_LIMIT,
} from '@za/shared';
import {
  saveGreetingCardMessage,
  useGreetingCardMessage,
} from './greeting-card-message';

describe('cleanGreetingCardMessage', () => {
  it.each([
    [
      'keeps her line breaks, not stray spaces',
      '  To Noor \r\n\n  well   done ',
      'To Noor\nwell done',
    ],
    ['drops what cannot be printed', 'a\u0007b\u202Ec\td', 'abc d'],
    ['has nothing to say about nothing', ' \n \n', ''],
    ['is not fooled by other things', { text: 'x' }, ''],
    [
      'puts too many lines on the last one',
      'a\nb\nc\nd\ne\nf\ng',
      'a\nb\nc\nd\ne\nf g',
    ],
    ['keeps emoji whole', 'x👩‍⚕️', 'x👩‍⚕️'],
  ])('%s', (_, text, expected) => {
    expect(cleanGreetingCardMessage(text)).toBe(expected);
  });

  it('stops at the limit, and not halfway an emoji', () => {
    const almost = 'x'.repeat(GREETING_CARD_MESSAGE_LIMIT - 1);
    expect(cleanGreetingCardMessage(`${almost}yz`)).toBe(`${almost}y`);
    expect(cleanGreetingCardMessage(`${almost}😀`)).toBe(almost);
  });
});

describe('useGreetingCardMessage', () => {
  beforeEach(() => act(() => saveGreetingCardMessage('')));

  it('is the same everywhere on the page, and still there on the next one', () => {
    const box = renderHook(() => useGreetingCardMessage());
    const checkout = renderHook(() => useGreetingCardMessage());
    expect(box.result.current[0]).toBe('');

    act(() => box.result.current[1]('  مبروك  '));
    expect(checkout.result.current[0]).toBe('مبروك');
    expect(localStorage.getItem('za-greeting-card')).toBe('مبروك');

    act(() => checkout.result.current[1](''));
    expect(box.result.current[0]).toBe('');
    expect(localStorage.getItem('za-greeting-card')).toBeNull();
  });

  it('follows another tab', () => {
    const { result } = renderHook(() => useGreetingCardMessage());
    localStorage.setItem('za-greeting-card', 'from there');
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'za-greeting-card' }),
      );
    });
    expect(result.current[0]).toBe('from there');
  });
});

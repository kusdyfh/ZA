import { createRef, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { GreetingCard } from './greeting-card';

const FONTS = { ribbon: 'Ruqaa', message: 'Playpen' };

function show(message: string, isOwnMessage = false) {
  render(
    <GreetingCard
      ribbon="يليق بك الطب"
      message={message}
      isOwnMessage={isOwnMessage}
      fonts={FONTS}
    />,
  );
  const card = screen.getByRole('img');
  return { card, words: card.querySelectorAll('p')[1]! };
}

describe('GreetingCard', () => {
  it('letters the words of the store: capitals, with a heart for every O', () => {
    const { card, words } = show('Your daily dose of comfort');
    expect(words).toHaveTextContent('YUR DAILY DSE F CMFRT');
    expect(words.querySelectorAll('svg')).toHaveLength(5);
    // Read aloud as it was written.
    expect(card).toHaveAccessibleName(
      'يليق بك الطب. Your daily dose of comfort',
    );
  });

  it('shows her own words, and Arabic, just as they were written', () => {
    const { words } = show('You got this, Noor', true);
    expect(words).toHaveTextContent('You got this, Noor');
    expect(words.querySelector('svg')).toBeNull();
  });

  it('keeps her line breaks, and makes words smaller rather than break them', () => {
    const { words } = show('إلى نور\nمبروك التخرج', true);
    expect(words.textContent).toBe('إلى نور\nمبروك التخرج');
    expect(words.querySelectorAll('.whitespace-nowrap')).toHaveLength(4);
  });

  it('can be written on, in place of the words of the store', () => {
    const field = createRef<HTMLTextAreaElement>();
    function Writing() {
      const [value, setValue] = useState('');
      return (
        <GreetingCard
          ribbon="يليق بك الطب"
          message="Your daily dose of comfort"
          fonts={FONTS}
          field={{
            ref: field,
            value,
            onChange: setValue,
            label: 'Your words',
            placeholder: 'Write here',
            maxLength: 12,
          }}
        />
      );
    }
    render(<Writing />);
    // A field inside a picture would be hidden from screen readers.
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    const lines = screen.getByRole('textbox', { name: 'Your words' });
    expect(lines).toBe(field.current);
    expect(lines).toHaveAttribute('placeholder', 'Write here');
    expect(lines).toHaveAttribute('maxlength', '12');
    fireEvent.change(lines, { target: { value: 'Well done' } });
    expect(lines).toHaveValue('Well done');
    expect(screen.queryByText(/daily/i)).not.toBeInTheDocument();
  });

  describe('sets the words as large as there is room for', () => {
    /** As if text took this much height for every cqw of its size. */
    let heightOfText: number;
    const describeSize = (name: string, get: (this: HTMLElement) => number) =>
      Object.defineProperty(HTMLElement.prototype, name, {
        configurable: true,
        get,
      });
    beforeEach(() => {
      // jsdom drops sizes in cqw, a unit it doesn't know.
      const sizes = new WeakMap<object, string>();
      const { prototype } = CSSStyleDeclaration;
      jest.spyOn(prototype, 'fontSize', 'set').mockImplementation(function (
        this: object,
        size,
      ) {
        sizes.set(this, size);
      });
      jest.spyOn(prototype, 'fontSize', 'get').mockImplementation(function (
        this: object,
      ) {
        return sizes.get(this) ?? '';
      });
      describeSize('clientHeight', () => 100);
      describeSize('offsetHeight', function () {
        return parseFloat(this.style.fontSize) * heightOfText;
      });
    });
    afterEach(() => {
      jest.restoreAllMocks();
      for (const name of ['clientHeight', 'offsetHeight']) {
        Reflect.deleteProperty(HTMLElement.prototype, name);
      }
    });

    it.each([
      ['few words: the largest size', 1, '13.0cqw'],
      ['more words: what fits', 12.5, '8.0cqw'],
      ['too many: never too small to read', 90, '4.0cqw'],
    ])('%s', (_, height, size) => {
      heightOfText = height;
      const { words } = show('Hello', true);
      expect(words.style.fontSize).toBe(size);
    });
  });
});

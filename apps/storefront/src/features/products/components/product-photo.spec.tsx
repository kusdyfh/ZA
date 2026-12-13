import { render, screen } from '@testing-library/react';
import { ProductPhoto } from './product-photo';

function layerOf(name: string): HTMLElement {
  return screen.getByRole('img', { name }).parentElement as HTMLElement;
}

describe('ProductPhoto', () => {
  it('zooms and moves the photo by its framing', () => {
    render(
      <ProductPhoto
        src="/products/a.jpg"
        alt="Scrub set"
        sizes="300px"
        framing={{ zoom: 1.5, offsetX: -10, offsetY: 4.5 }}
      />,
    );
    expect(layerOf('Scrub set').style.transform).toBe(
      'translate(-10%, 4.5%) scale(1.5)',
    );
  });

  it('shows the whole photo when it has no framing, or the default one', () => {
    const { rerender } = render(
      <ProductPhoto src="/products/a.jpg" alt="Scrub set" sizes="300px" />,
    );
    expect(layerOf('Scrub set').style.transform).toBe('');

    rerender(
      <ProductPhoto
        src="/products/a.jpg"
        alt="Scrub set"
        sizes="300px"
        framing={{ zoom: 1, offsetX: 0, offsetY: 0 }}
      />,
    );
    expect(layerOf('Scrub set').style.transform).toBe('');
  });

  it('blends the framed layer onto the frame, with the photo contained in it', () => {
    render(
      <ProductPhoto
        src="/products/a.jpg"
        alt="Scrub set"
        sizes="300px"
        framing={{ zoom: 2, offsetX: 0, offsetY: 0 }}
      />,
    );
    expect(layerOf('Scrub set')).toHaveClass('mix-blend-multiply');
    expect(screen.getByRole('img', { name: 'Scrub set' })).toHaveClass(
      'object-contain',
    );
  });
});

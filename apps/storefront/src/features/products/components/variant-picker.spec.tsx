import { render, screen } from '@testing-library/react';
import { VariantPicker } from './variant-picker';
import type { ProductVariant } from '../types';

jest.mock('@/features/colors/api', () => ({
  useColorsQuery: () => ({
    data: {
      data: [
        { id: 'color-1', name: 'Plum', hexCode: '#7B4D6D' },
        { id: 'color-2', name: 'Navy', hexCode: '#1F2A44' },
      ],
    },
  }),
}));

jest.mock('@/features/sizes/api', () => ({
  useSizesQuery: () => ({ data: { data: [] } }),
}));

const variants: ProductVariant[] = ['color-1', 'color-2'].map((colorId) => ({
  id: `variant-${colorId}`,
  productId: 'product-1',
  sku: `SKU-${colorId}`,
  barcode: null,
  colorId,
  sizeId: null,
  priceOverride: null,
}));

function renderPicker(colorNote: string | null) {
  return render(
    <VariantPicker
      variants={variants}
      selectedColorId="color-2"
      colorNote={colorNote}
      selectedSizeId={null}
      onSelectColor={jest.fn()}
      onSelectSize={jest.fn()}
    />,
  );
}

describe('VariantPicker', () => {
  it("shows the store's note under the colors, in the note's own direction", () => {
    renderPicker('يتأخر توصيل هذا اللون 7–10 أيام');

    const note = screen.getByText('يتأخر توصيل هذا اللون 7–10 أيام');
    expect(note.closest('p')).toHaveAttribute('dir', 'auto');
    expect(note.closest('[aria-live="polite"]')).toBeInTheDocument();
  });

  it('shows no note when the picked color has none', () => {
    const { container } = renderPicker(null);

    expect(
      container.querySelector('[aria-live="polite"]'),
    ).toBeEmptyDOMElement();
  });
});

export const PRODUCT_COLOR_NOTE_REPOSITORY = Symbol(
  'PRODUCT_COLOR_NOTE_REPOSITORY',
);

/** A product's note for one of its colors, shown on the product page when that color is picked. */
export interface ProductColorNoteItem {
  colorId: string;
  note: string;
}

/** No storeId parameter: same reasoning as ProductSpecificationRepository (see docs/v2/adr/0013). */
export interface ProductColorNoteRepository {
  replaceForProduct(
    productId: string,
    notes: ProductColorNoteItem[],
  ): Promise<void>;
  listByProduct(productId: string): Promise<ProductColorNoteItem[]>;
}

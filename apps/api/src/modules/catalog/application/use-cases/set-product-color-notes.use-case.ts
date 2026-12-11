import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  PRODUCT_COLOR_NOTE_REPOSITORY,
  type ProductColorNoteItem,
  type ProductColorNoteRepository,
} from '../../domain/repositories/product-color-note.repository';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../../domain/repositories/product.repository';
import {
  COLOR_REPOSITORY,
  type ColorRepository,
} from '../../domain/repositories/color.repository';
import {
  PRODUCT_VARIANT_REPOSITORY,
  type ProductVariantRepository,
} from '../../domain/repositories/product-variant.repository';
import {
  ColorNoteGivenTwiceError,
  ColorNoteNotOnProductError,
  ColorNotFoundError,
  ProductNotFoundError,
} from '../../domain/errors/catalog.errors';

export interface SetProductColorNotesInput {
  productId: string;
  notes: ProductColorNoteItem[];
}

/**
 * Fully replaces a product's color notes: one short note per color, shown
 * on the product page when a shopper picks that color (a later delivery,
 * say). Notes are trimmed and blank ones dropped, so clearing the text
 * removes the note. Validates the whole set before writing anything: each
 * color appears once, exists in the current store, and is one of the
 * product's own variant colors (a note for a color the product isn't sold
 * in would never be shown, so it is a mistake, as with media).
 */
@Injectable()
export class SetProductColorNotesUseCase {
  constructor(
    @Inject(PRODUCT_COLOR_NOTE_REPOSITORY)
    private readonly colorNotes: ProductColorNoteRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(COLOR_REPOSITORY) private readonly colors: ColorRepository,
    @Inject(PRODUCT_VARIANT_REPOSITORY)
    private readonly variants: ProductVariantRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: SetProductColorNotesInput): Promise<void> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const product = await this.products.findById(storeId, input.productId);
    if (!product) {
      throw new ProductNotFoundError(input.productId);
    }

    const notes = input.notes
      .map((item) => ({ colorId: item.colorId, note: item.note.trim() }))
      .filter((item) => item.note !== '');

    const colorIds = new Set<string>();
    for (const { colorId } of notes) {
      if (colorIds.has(colorId)) {
        throw new ColorNoteGivenTwiceError(colorId);
      }
      colorIds.add(colorId);
    }
    for (const colorId of colorIds) {
      if (!(await this.colors.findById(storeId, colorId))) {
        throw new ColorNotFoundError(colorId);
      }
    }
    if (colorIds.size > 0) {
      const productColors = new Set(
        (await this.variants.listByProduct(storeId, product.id)).map(
          (variant) => variant.colorId,
        ),
      );
      const stray = [...colorIds].find(
        (colorId) => !productColors.has(colorId),
      );
      if (stray) {
        throw new ColorNoteNotOnProductError(stray);
      }
    }

    await this.colorNotes.replaceForProduct(product.id, notes);
  }
}

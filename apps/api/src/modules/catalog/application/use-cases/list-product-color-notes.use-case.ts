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
import { ProductNotFoundError } from '../../domain/errors/catalog.errors';

export interface ListProductColorNotesInput {
  productId: string;
}

/** The admin's read of a product's color notes (shoppers get them with the product detail). */
@Injectable()
export class ListProductColorNotesUseCase {
  constructor(
    @Inject(PRODUCT_COLOR_NOTE_REPOSITORY)
    private readonly colorNotes: ProductColorNoteRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(
    input: ListProductColorNotesInput,
  ): Promise<ProductColorNoteItem[]> {
    const storeId = await this.storeContext.getCurrentStoreId();
    if (!(await this.products.findById(storeId, input.productId))) {
      throw new ProductNotFoundError(input.productId);
    }
    return this.colorNotes.listByProduct(input.productId);
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  SIZE_REPOSITORY,
  type SizeRepository,
} from '../../domain/repositories/size.repository';
import {
  SizeInUseError,
  SizeNotFoundError,
} from '../../domain/errors/catalog.errors';

export interface DeleteSizeInput {
  sizeId: string;
}

/**
 * Only a size no saved variant uses can go: ProductVariant.sizeId is
 * `onDelete: SetNull` (schema.prisma), so deleting a size in use would leave
 * those variants unlabelled.
 */
@Injectable()
export class DeleteSizeUseCase {
  constructor(
    @Inject(SIZE_REPOSITORY) private readonly sizes: SizeRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: DeleteSizeInput): Promise<void> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const size = await this.sizes.findById(storeId, input.sizeId);
    if (!size) {
      throw new SizeNotFoundError(input.sizeId);
    }
    const productCount = await this.sizes.countProductsUsing(storeId, size.id);
    if (productCount > 0) {
      throw new SizeInUseError(size.label, productCount);
    }
    await this.sizes.delete(storeId, size.id);
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  COLOR_REPOSITORY,
  type ColorRepository,
} from '../../domain/repositories/color.repository';
import {
  ColorInUseError,
  ColorNotFoundError,
} from '../../domain/errors/catalog.errors';

export interface DeleteColorInput {
  colorId: string;
}

/**
 * Only a color no saved variant uses can go: ProductVariant.colorId is
 * `onDelete: SetNull` (schema.prisma), so deleting a color in use would leave
 * those variants unlabelled. Its per-product notes go with it (cascade), and
 * images tagged with it become shared by every color (SetNull).
 */
@Injectable()
export class DeleteColorUseCase {
  constructor(
    @Inject(COLOR_REPOSITORY) private readonly colors: ColorRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: DeleteColorInput): Promise<void> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const color = await this.colors.findById(storeId, input.colorId);
    if (!color) {
      throw new ColorNotFoundError(input.colorId);
    }
    const productCount = await this.colors.countProductsUsing(
      storeId,
      color.id,
    );
    if (productCount > 0) {
      throw new ColorInUseError(color.name, productCount);
    }
    await this.colors.delete(storeId, color.id);
  }
}

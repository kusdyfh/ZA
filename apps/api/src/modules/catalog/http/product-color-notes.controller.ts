import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { SetProductColorNotesUseCase } from '../application/use-cases/set-product-color-notes.use-case';
import { ListProductColorNotesUseCase } from '../application/use-cases/list-product-color-notes.use-case';
import { SetProductColorNotesDto } from '../application/dto/set-product-color-notes.dto';
import { ProductColorNoteResponseDto } from '../application/dto/product-color-note-response.dto';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';

/**
 * A product's note per color (e.g. "ships in 7–10 days"), set in the
 * admin's product builder. Admin-only: shoppers get the notes with the
 * product detail, which only serves Active products.
 */
@ApiTags('Catalog — Product Color Notes')
@ApiBearerAuth('access-token')
@Controller('catalog/products/:productId/color-notes')
export class ProductColorNotesController {
  constructor(
    private readonly setProductColorNotes: SetProductColorNotesUseCase,
    private readonly listProductColorNotes: ListProductColorNotesUseCase,
  ) {}

  @Put()
  @RequirePermission(PERMISSION_KEYS.PRODUCTS_MANAGE)
  @ApiOkResponse({ description: 'Color notes replaced.' })
  async set(
    @Param('productId') productId: string,
    @Body() dto: SetProductColorNotesDto,
  ): Promise<{ replaced: true }> {
    await this.setProductColorNotes.execute({ productId, notes: dto.notes });
    return { replaced: true };
  }

  @Get()
  @RequirePermission(PERMISSION_KEYS.PRODUCTS_VIEW)
  @ApiOkResponse({ type: ProductColorNoteResponseDto, isArray: true })
  async list(
    @Param('productId') productId: string,
  ): Promise<ProductColorNoteResponseDto[]> {
    const notes = await this.listProductColorNotes.execute({ productId });
    return notes.map((item) => ProductColorNoteResponseDto.fromItem(item));
  }
}

import type { ProductColorNoteItem } from '../../domain/repositories/product-color-note.repository';

export class ProductColorNoteResponseDto {
  colorId!: string;
  note!: string;

  static fromItem(item: ProductColorNoteItem): ProductColorNoteResponseDto {
    const dto = new ProductColorNoteResponseDto();
    dto.colorId = item.colorId;
    dto.note = item.note;
    return dto;
  }
}

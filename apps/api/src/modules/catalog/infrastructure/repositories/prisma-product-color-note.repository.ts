import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type {
  ProductColorNoteItem,
  ProductColorNoteRepository,
} from '../../domain/repositories/product-color-note.repository';

@Injectable()
export class PrismaProductColorNoteRepository implements ProductColorNoteRepository {
  constructor(private readonly prisma: PrismaService) {}

  async replaceForProduct(
    productId: string,
    notes: ProductColorNoteItem[],
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.productColorNote.deleteMany({ where: { productId } }),
      this.prisma.productColorNote.createMany({
        data: notes.map((item) => ({
          productId,
          colorId: item.colorId,
          note: item.note,
        })),
      }),
    ]);
  }

  async listByProduct(productId: string): Promise<ProductColorNoteItem[]> {
    const records = await this.prisma.productColorNote.findMany({
      where: { productId },
      orderBy: { colorId: 'asc' },
    });
    return records.map((record) => ({
      colorId: record.colorId,
      note: record.note,
    }));
  }
}

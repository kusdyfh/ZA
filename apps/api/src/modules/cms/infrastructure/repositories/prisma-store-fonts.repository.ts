import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { StoreFonts } from '@za/shared';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type {
  StoreFontsRepository,
  StoredStoreFonts,
} from '../../domain/repositories/store-fonts.repository';

@Injectable()
export class PrismaStoreFontsRepository implements StoreFontsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(storeId: string): Promise<StoredStoreFonts | null> {
    const record = await this.prisma.storeFonts.findUnique({
      where: { storeId },
    });
    return record ? { fonts: record.fonts, updatedAt: record.updatedAt } : null;
  }

  async save(
    storeId: string,
    fonts: Partial<StoreFonts>,
  ): Promise<StoredStoreFonts> {
    // A role left out of the choice is simply not stored.
    const document: Prisma.InputJsonObject = Object.fromEntries(
      Object.entries(fonts).filter(([, id]) => typeof id === 'string'),
    );
    const record = await this.prisma.storeFonts.upsert({
      where: { storeId },
      update: { fonts: document },
      create: { storeId, fonts: document },
    });
    return { fonts: record.fonts, updatedAt: record.updatedAt };
  }
}

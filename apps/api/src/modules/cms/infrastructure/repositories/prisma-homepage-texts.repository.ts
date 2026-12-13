import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { HomepageTexts } from '@za/shared';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type {
  HomepageTextsRepository,
  StoredHomepageTexts,
} from '../../domain/repositories/homepage-texts.repository';

@Injectable()
export class PrismaHomepageTextsRepository implements HomepageTextsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(storeId: string): Promise<StoredHomepageTexts | null> {
    const record = await this.prisma.homepageTexts.findUnique({
      where: { storeId },
    });
    return record ? { texts: record.texts, updatedAt: record.updatedAt } : null;
  }

  async save(
    storeId: string,
    texts: Partial<HomepageTexts>,
  ): Promise<StoredHomepageTexts> {
    const document: Prisma.InputJsonObject = Object.fromEntries(
      Object.entries(texts).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string',
      ),
    );
    const record = await this.prisma.homepageTexts.upsert({
      where: { storeId },
      update: { texts: document },
      create: { storeId, texts: document },
    });
    return { texts: record.texts, updatedAt: record.updatedAt };
  }
}

import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { BrandStory } from '@za/shared';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type {
  BrandStoryRepository,
  StoredBrandStory,
} from '../../domain/repositories/brand-story.repository';

@Injectable()
export class PrismaBrandStoryRepository implements BrandStoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(storeId: string): Promise<StoredBrandStory | null> {
    const record = await this.prisma.brandStory.findUnique({
      where: { storeId },
    });
    return record ? { story: record.story, updatedAt: record.updatedAt } : null;
  }

  async save(storeId: string, story: BrandStory): Promise<StoredBrandStory> {
    const document: Prisma.InputJsonObject = {
      ...story,
      pages: story.pages.map(({ eyebrow, title, text }) => ({
        eyebrow,
        title,
        text,
      })),
    };
    const record = await this.prisma.brandStory.upsert({
      where: { storeId },
      update: { story: document },
      create: { storeId, story: document },
    });
    return { story: record.story, updatedAt: record.updatedAt };
  }
}

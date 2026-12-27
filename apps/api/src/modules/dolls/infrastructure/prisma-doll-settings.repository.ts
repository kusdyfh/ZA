import { Injectable } from '@nestjs/common';
import type { DollSettings } from '@za/shared';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import type {
  DollSettingsRepository,
  StoredDollSettings,
} from '../domain/doll-settings.repository';

@Injectable()
export class PrismaDollSettingsRepository implements DollSettingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  find(storeId: string): Promise<StoredDollSettings | null> {
    return this.prisma.dollSettings.findUnique({
      where: { storeId },
      select: { settings: true, updatedAt: true },
    });
  }

  save(storeId: string, settings: DollSettings): Promise<StoredDollSettings> {
    const document = {
      ...settings,
      discount: { ...settings.discount },
    };
    return this.prisma.dollSettings.upsert({
      where: { storeId },
      update: { settings: document },
      create: { storeId, settings: document },
      select: { settings: true, updatedAt: true },
    });
  }
}

import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type { InvoiceSettings } from '../../domain/invoice-settings';
import type {
  InvoiceSettingsRepository,
  StoredInvoiceSettings,
} from '../../domain/repositories/invoice-settings.repository';

@Injectable()
export class PrismaInvoiceSettingsRepository implements InvoiceSettingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(storeId: string): Promise<StoredInvoiceSettings | null> {
    const record = await this.prisma.invoiceSettings.findUnique({
      where: { storeId },
    });
    return record
      ? { settings: record.settings, updatedAt: record.updatedAt }
      : null;
  }

  async save(
    storeId: string,
    settings: InvoiceSettings,
  ): Promise<StoredInvoiceSettings> {
    // A flat object of strings and booleans; Prisma's JSON input type just can't see that structurally.
    const document = settings as unknown as Prisma.InputJsonObject;
    const record = await this.prisma.invoiceSettings.upsert({
      where: { storeId },
      update: { settings: document },
      create: { storeId, settings: document },
    });
    return { settings: record.settings, updatedAt: record.updatedAt };
  }
}

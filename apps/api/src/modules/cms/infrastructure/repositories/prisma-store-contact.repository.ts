import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { StoreContact } from '@za/shared';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type {
  StoreContactRepository,
  StoredStoreContact,
} from '../../domain/repositories/store-contact.repository';

@Injectable()
export class PrismaStoreContactRepository implements StoreContactRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(storeId: string): Promise<StoredStoreContact | null> {
    const record = await this.prisma.storeContact.findUnique({
      where: { storeId },
    });
    return record
      ? { contact: record.contact, updatedAt: record.updatedAt }
      : null;
  }

  async save(
    storeId: string,
    contact: StoreContact,
  ): Promise<StoredStoreContact> {
    const document: Prisma.InputJsonObject = {
      ...contact,
      socials: contact.socials.map(({ platform, url }) => ({ platform, url })),
    };
    const record = await this.prisma.storeContact.upsert({
      where: { storeId },
      update: { contact: document },
      create: { storeId, contact: document },
    });
    return { contact: record.contact, updatedAt: record.updatedAt };
  }
}

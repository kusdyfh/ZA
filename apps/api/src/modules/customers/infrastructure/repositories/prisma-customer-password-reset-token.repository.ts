import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type {
  CreateCustomerPasswordResetLinkData,
  CustomerPasswordResetLink,
  CustomerPasswordResetTokenRepository,
} from '../../domain/repositories/customer-password-reset-token.repository';

@Injectable()
export class PrismaCustomerPasswordResetTokenRepository implements CustomerPasswordResetTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async replaceForCustomer(
    data: CreateCustomerPasswordResetLinkData,
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.customerPasswordResetToken.deleteMany({
        where: { customerId: data.customerId, usedAt: null },
      }),
      this.prisma.customerPasswordResetToken.create({
        data: {
          customerId: data.customerId,
          tokenHash: data.tokenHash,
          createdById: data.createdById,
          expiresAt: data.expiresAt,
        },
      }),
    ]);
  }

  async findByTokenHash(
    tokenHash: string,
  ): Promise<CustomerPasswordResetLink | null> {
    const record = await this.prisma.customerPasswordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, customerId: true, expiresAt: true, usedAt: true },
    });
    return record;
  }

  async claim(id: string, usedAt: Date): Promise<boolean> {
    const claimed = await this.prisma.customerPasswordResetToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt },
    });
    return claimed.count === 1;
  }
}

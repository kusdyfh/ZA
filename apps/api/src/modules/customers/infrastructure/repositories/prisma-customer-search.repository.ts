import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type { Customer } from '../../domain/entities/customer.entity';
import type { CustomerSearchRepository } from '../../domain/repositories/customer-search.repository';
import { CustomerMapper } from '../mappers/customer.mapper';

@Injectable()
export class PrismaCustomerSearchRepository implements CustomerSearchRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByPhone(
    storeId: string,
    phone: string,
    limit: number,
  ): Promise<Customer[]> {
    const records = await this.prisma.customer.findMany({
      where: { storeId, phone },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return records.map((record) => CustomerMapper.toDomain(record));
  }
}

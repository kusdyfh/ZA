import { Module } from '@nestjs/common';
import { INVOICE_SETTINGS_REPOSITORY } from './domain/repositories/invoice-settings.repository';
import { PrismaInvoiceSettingsRepository } from './infrastructure/repositories/prisma-invoice-settings.repository';
import { GetInvoiceSettingsUseCase } from './application/use-cases/get-invoice-settings.use-case';
import { UpdateInvoiceSettingsUseCase } from './application/use-cases/update-invoice-settings.use-case';
import { InvoiceSettingsController } from './http/invoice-settings.controller';

/** Printed order invoices — the store's invoice design, edited from the admin and used when printing an order. */
@Module({
  controllers: [InvoiceSettingsController],
  providers: [
    {
      provide: INVOICE_SETTINGS_REPOSITORY,
      useClass: PrismaInvoiceSettingsRepository,
    },
    GetInvoiceSettingsUseCase,
    UpdateInvoiceSettingsUseCase,
  ],
})
export class InvoicesModule {}

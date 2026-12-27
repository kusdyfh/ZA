import { Module } from '@nestjs/common';
import { DollDiscountService } from './application/doll-discount.service';
import { DollSettingsService } from './application/doll-settings.service';
import { DOLL_SETTINGS_REPOSITORY } from './domain/doll-settings.repository';
import { DollSettingsController } from './http/doll-settings.controller';
import { StorefrontDollSettingsController } from './http/storefront-doll-settings.controller';
import { PrismaDollSettingsRepository } from './infrastructure/prisma-doll-settings.repository';

/**
 * The store's dolls. A doll is a product like any other (Catalog), ticked for
 * the homepage's doll cabinet; what is set here is the words around her and
 * what she costs less when she is bought with a scrub. Checkout takes that
 * discount off through `DollDiscountService`.
 */
@Module({
  controllers: [DollSettingsController, StorefrontDollSettingsController],
  providers: [
    DollSettingsService,
    DollDiscountService,
    {
      provide: DOLL_SETTINGS_REPOSITORY,
      useClass: PrismaDollSettingsRepository,
    },
  ],
  exports: [DollDiscountService],
})
export class DollsModule {}

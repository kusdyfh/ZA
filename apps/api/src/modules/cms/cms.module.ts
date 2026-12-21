import { Module } from '@nestjs/common';
import { CMS_PAGE_REPOSITORY } from './domain/repositories/cms-page.repository';
import { PrismaCmsPageRepository } from './infrastructure/repositories/prisma-cms-page.repository';
import { UpsertCmsPageUseCase } from './application/use-cases/upsert-cms-page.use-case';
import { SetCmsPagePublishedUseCase } from './application/use-cases/set-cms-page-published.use-case';
import { ListCmsPagesUseCase } from './application/use-cases/list-cms-pages.use-case';
import { GetCmsPageUseCase } from './application/use-cases/get-cms-page.use-case';
import { GetPublicCmsPageUseCase } from './application/use-cases/get-public-cms-page.use-case';
import { CmsController } from './http/cms.controller';
import { StorefrontCmsController } from './http/storefront-cms.controller';
import { HOMEPAGE_TEXTS_REPOSITORY } from './domain/repositories/homepage-texts.repository';
import { PrismaHomepageTextsRepository } from './infrastructure/repositories/prisma-homepage-texts.repository';
import { GetHomepageTextsUseCase } from './application/use-cases/get-homepage-texts.use-case';
import { UpdateHomepageTextsUseCase } from './application/use-cases/update-homepage-texts.use-case';
import { HomepageTextsController } from './http/homepage-texts.controller';
import { StorefrontHomepageTextsController } from './http/storefront-homepage-texts.controller';
import { STORE_FONTS_REPOSITORY } from './domain/repositories/store-fonts.repository';
import { PrismaStoreFontsRepository } from './infrastructure/repositories/prisma-store-fonts.repository';
import { GetStoreFontsUseCase } from './application/use-cases/get-store-fonts.use-case';
import { UpdateStoreFontsUseCase } from './application/use-cases/update-store-fonts.use-case';
import { StoreFontsController } from './http/store-fonts.controller';
import { StorefrontStoreFontsController } from './http/storefront-store-fonts.controller';
import { BRAND_STORY_REPOSITORY } from './domain/repositories/brand-story.repository';
import { PrismaBrandStoryRepository } from './infrastructure/repositories/prisma-brand-story.repository';
import { GetBrandStoryUseCase } from './application/use-cases/get-brand-story.use-case';
import { UpdateBrandStoryUseCase } from './application/use-cases/update-brand-story.use-case';
import { BrandStoryController } from './http/brand-story.controller';
import { StorefrontBrandStoryController } from './http/storefront-brand-story.controller';
import { STORE_CONTACT_REPOSITORY } from './domain/repositories/store-contact.repository';
import { PrismaStoreContactRepository } from './infrastructure/repositories/prisma-store-contact.repository';
import { GetStoreContactUseCase } from './application/use-cases/get-store-contact.use-case';
import { UpdateStoreContactUseCase } from './application/use-cases/update-store-contact.use-case';
import { StoreContactController } from './http/store-contact.controller';
import { StorefrontStoreContactController } from './http/storefront-store-contact.controller';

/** CMS (ADR 0025) — About/Contact/FAQ/Privacy Policy/Terms of Service, the homepage's section texts, the brand story its book tells, the store's Arabic fonts and its contact details and social links, managed from the admin dashboard, read publicly by the storefront. */
@Module({
  controllers: [
    CmsController,
    StorefrontCmsController,
    HomepageTextsController,
    StorefrontHomepageTextsController,
    StoreFontsController,
    StorefrontStoreFontsController,
    BrandStoryController,
    StorefrontBrandStoryController,
    StoreContactController,
    StorefrontStoreContactController,
  ],
  providers: [
    { provide: CMS_PAGE_REPOSITORY, useClass: PrismaCmsPageRepository },
    UpsertCmsPageUseCase,
    SetCmsPagePublishedUseCase,
    ListCmsPagesUseCase,
    GetCmsPageUseCase,
    GetPublicCmsPageUseCase,
    {
      provide: HOMEPAGE_TEXTS_REPOSITORY,
      useClass: PrismaHomepageTextsRepository,
    },
    GetHomepageTextsUseCase,
    UpdateHomepageTextsUseCase,
    { provide: STORE_FONTS_REPOSITORY, useClass: PrismaStoreFontsRepository },
    GetStoreFontsUseCase,
    UpdateStoreFontsUseCase,
    { provide: BRAND_STORY_REPOSITORY, useClass: PrismaBrandStoryRepository },
    GetBrandStoryUseCase,
    UpdateBrandStoryUseCase,
    {
      provide: STORE_CONTACT_REPOSITORY,
      useClass: PrismaStoreContactRepository,
    },
    GetStoreContactUseCase,
    UpdateStoreContactUseCase,
  ],
})
export class CmsModule {}

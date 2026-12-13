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

/** CMS (ADR 0025) — About/Contact/FAQ/Privacy Policy/Terms of Service and the homepage's section texts, managed from the admin dashboard, read publicly by the storefront. */
@Module({
  controllers: [
    CmsController,
    StorefrontCmsController,
    HomepageTextsController,
    StorefrontHomepageTextsController,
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
  ],
})
export class CmsModule {}

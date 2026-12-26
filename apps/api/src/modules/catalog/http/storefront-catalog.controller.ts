import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { DEFAULT_PHOTO_FRAMING } from '@za/shared';
import { ListFeaturedProductsUseCase } from '../application/use-cases/list-featured-products.use-case';
import { ListBestSellersUseCase } from '../application/use-cases/list-best-sellers.use-case';
import { ListNewArrivalsUseCase } from '../application/use-cases/list-new-arrivals.use-case';
import { ListProductsUseCase } from '../application/use-cases/list-products.use-case';
import { GetPublicProductBySlugUseCase } from '../application/use-cases/get-public-product-by-slug.use-case';
import { GetPublicProductDetailUseCase } from '../application/use-cases/get-public-product-detail.use-case';
import { ListPublicProductVariantsUseCase } from '../application/use-cases/list-public-product-variants.use-case';
import { ListPublicProductOptionsUseCase } from '../application/use-cases/list-public-product-options.use-case';
import { ListPublicCollectionsUseCase } from '../application/use-cases/list-public-collections.use-case';
import { ListPublicCollectionProductsUseCase } from '../application/use-cases/list-public-collection-products.use-case';
import { GetCardPhotoFramingsUseCase } from '../application/use-cases/get-card-photo-framings.use-case';
import { PublicListProductsQueryDto } from '../application/dto/public-list-products-query.dto';
import { PublicListProductOptionsQueryDto } from '../application/dto/public-list-product-options-query.dto';
import { PublicProductOptionsResponseDto } from '../application/dto/public-product-options-response.dto';
import { PublicProductDetailResponseDto } from '../application/dto/public-product-detail-response.dto';
import { ProductResponseDto } from '../application/dto/product-response.dto';
import { ProductVariantResponseDto } from '../application/dto/product-variant-response.dto';
import { ProductMediaResponseDto } from '../application/dto/product-media-response.dto';
import { ProductSpecificationResponseDto } from '../application/dto/product-specification-response.dto';
import { ProductColorNoteResponseDto } from '../application/dto/product-color-note-response.dto';
import { CollectionResponseDto } from '../application/dto/collection-response.dto';
import type { Product } from '../domain/entities/product.entity';
import { PRODUCT_STATUS } from '../domain/constants/product-status.constants';
import type { ProductPlacementValue } from '../domain/constants/product-placement.constants';
import {
  paginate,
  type PaginatedResult,
} from '../../../shared/pagination/paginate';
import { Public } from '../../../shared/decorators/public.decorator';

/**
 * Curated, ACTIVE-only storefront product lists — docs/11-STOREFRONT-SPEC.md.
 * Fully public: no admin identity is ever required to browse the store.
 *
 * Extended in Epic 9.5 (ADR 0021) with the general public catalog-browse
 * surface (list/search/filter, product-by-slug, variants, collections)
 * that never existed before — every route below still requires nothing
 * more than `@Public()`, and every one is a thin composition over
 * already-existing Catalog use-cases (ADR 0021 §2).
 *
 * Every product it returns carries `ogImageFraming`, how its photo sits in
 * the storefront's frame (looked up per response in one query).
 */
@ApiTags('Catalog — Storefront')
@Public()
@Controller('catalog/storefront')
export class StorefrontCatalogController {
  constructor(
    private readonly listFeaturedProducts: ListFeaturedProductsUseCase,
    private readonly listBestSellers: ListBestSellersUseCase,
    private readonly listNewArrivals: ListNewArrivalsUseCase,
    private readonly listProducts: ListProductsUseCase,
    private readonly getPublicProductBySlug: GetPublicProductBySlugUseCase,
    private readonly getPublicProductDetail: GetPublicProductDetailUseCase,
    private readonly listPublicProductVariants: ListPublicProductVariantsUseCase,
    private readonly listPublicProductOptions: ListPublicProductOptionsUseCase,
    private readonly listPublicCollections: ListPublicCollectionsUseCase,
    private readonly listPublicCollectionProducts: ListPublicCollectionProductsUseCase,
    private readonly getCardPhotoFramings: GetCardPhotoFramingsUseCase,
  ) {}

  @Get('featured-products')
  @ApiOkResponse({ type: ProductResponseDto, isArray: true })
  async featuredProducts(): Promise<ProductResponseDto[]> {
    return this.present(await this.listFeaturedProducts.execute());
  }

  @Get('best-sellers')
  @ApiOkResponse({ type: ProductResponseDto, isArray: true })
  async bestSellers(): Promise<ProductResponseDto[]> {
    return this.present(await this.listBestSellers.execute());
  }

  @Get('new-arrivals')
  @ApiOkResponse({ type: ProductResponseDto, isArray: true })
  async newArrivals(): Promise<ProductResponseDto[]> {
    return this.present(await this.listNewArrivals.execute());
  }

  /**
   * General public product list/search/filter (ADR 0021 §2) — the
   * epic's "Public product listing", "Public products by category"
   * (via `categoryId`), "Public search" (via `search`), "Public
   * filtering", "Pagination", and "Sorting" scope items, all in one
   * endpoint. `status` is never accepted from the caller — always
   * forced to ACTIVE server-side.
   */
  @Get('products')
  @ApiOkResponse({ type: ProductResponseDto, isArray: true })
  async products(
    @Query() query: PublicListProductsQueryDto,
  ): Promise<PaginatedResult<ProductResponseDto>> {
    const products = await this.listProducts.execute({
      status: PRODUCT_STATUS.ACTIVE,
      categoryId: query.categoryId,
      brandId: query.brandId,
      colorId: query.colorId,
      sizeId: query.sizeId,
      isFeatured: query.isFeatured,
      isBestSeller: query.isBestSeller,
      isNewArrival: query.isNewArrival,
      placement: query.placement as ProductPlacementValue | undefined,
      priceMin: query.priceMin,
      priceMax: query.priceMax,
    });
    const dtos = products.map((product) =>
      ProductResponseDto.fromDomain(product),
    );
    const page = paginate(dtos, query, {
      searchableFields: ['name', 'sku'],
      sortableFields: ['name', 'price'],
    });
    // Only the page's products are shown, so only theirs are looked up.
    await this.addPhotoFramings(page.data);
    return page;
  }

  /**
   * A homepage section's products, each with its colors, sizes, photos and
   * prices, for a section where shoppers pick pieces without opening the
   * product page. One call instead of one detail call per product.
   */
  @Get('product-options')
  @ApiOkResponse({ type: PublicProductOptionsResponseDto, isArray: true })
  async productOptions(
    @Query() query: PublicListProductOptionsQueryDto,
  ): Promise<PublicProductOptionsResponseDto[]> {
    const products = await this.listPublicProductOptions.execute({
      placement: query.placement,
      limit: query.limit,
    });
    return products.map((options) =>
      PublicProductOptionsResponseDto.from(options),
    );
  }

  @Get('products/:slug')
  @ApiOkResponse({ type: ProductResponseDto })
  async productBySlug(
    @Param('slug') slug: string,
  ): Promise<ProductResponseDto> {
    const product = await this.getPublicProductBySlug.execute({ slug });
    const dto = ProductResponseDto.fromDomain(product);
    await this.addPhotoFramings([dto]);
    return dto;
  }

  @Get('products/:slug/detail')
  @ApiOkResponse({ type: PublicProductDetailResponseDto })
  async productDetailBySlug(
    @Param('slug') slug: string,
  ): Promise<PublicProductDetailResponseDto> {
    const detail = await this.getPublicProductDetail.execute({ slug });
    const toDto = (product: Product) => ProductResponseDto.fromDomain(product);
    const response = {
      product: toDto(detail.product),
      variants: detail.variants.map((variant) =>
        ProductVariantResponseDto.fromDomain(variant),
      ),
      media: detail.media.map((item) => ProductMediaResponseDto.fromItem(item)),
      specifications: detail.specifications.map((item) =>
        ProductSpecificationResponseDto.fromItem(item),
      ),
      colorNotes: detail.colorNotes.map((item) =>
        ProductColorNoteResponseDto.fromItem(item),
      ),
      related: detail.related.map(toDto),
      crossSell: detail.crossSell.map(toDto),
      upSell: detail.upSell.map(toDto),
    };
    await this.addPhotoFramings([
      response.product,
      ...response.related,
      ...response.crossSell,
      ...response.upSell,
    ]);
    return response;
  }

  @Get('products/:productId/variants')
  @ApiOkResponse({ type: ProductVariantResponseDto, isArray: true })
  async productVariants(
    @Param('productId') productId: string,
  ): Promise<ProductVariantResponseDto[]> {
    const variants = await this.listPublicProductVariants.execute({
      productId,
    });
    return variants.map((variant) =>
      ProductVariantResponseDto.fromDomain(variant),
    );
  }

  @Get('collections')
  @ApiOkResponse({ type: CollectionResponseDto, isArray: true })
  async collections(): Promise<CollectionResponseDto[]> {
    const collections = await this.listPublicCollections.execute();
    return collections.map((collection) =>
      CollectionResponseDto.fromDomain(collection),
    );
  }

  @Get('collections/:id/products')
  @ApiOkResponse({ type: ProductResponseDto, isArray: true })
  async collectionProducts(
    @Param('id') id: string,
  ): Promise<ProductResponseDto[]> {
    return this.present(
      await this.listPublicCollectionProducts.execute({ collectionId: id }),
    );
  }

  /** The products as responses, each with its photo's framing. */
  private async present(products: Product[]): Promise<ProductResponseDto[]> {
    const dtos = products.map((product) =>
      ProductResponseDto.fromDomain(product),
    );
    await this.addPhotoFramings(dtos);
    return dtos;
  }

  /** Sets each response's `ogImageFraming`: its cover's, or the default. */
  private async addPhotoFramings(dtos: ProductResponseDto[]): Promise<void> {
    const framings = await this.getCardPhotoFramings.execute(dtos);
    for (const dto of dtos) {
      dto.ogImageFraming = framings.get(dto.id) ?? { ...DEFAULT_PHOTO_FRAMING };
    }
  }
}

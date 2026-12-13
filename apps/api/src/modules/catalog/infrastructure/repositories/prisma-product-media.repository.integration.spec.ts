import { DEFAULT_PHOTO_FRAMING } from '@za/shared';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { PrismaProductMediaRepository } from './prisma-product-media.repository';

describe('PrismaProductMediaRepository (integration)', () => {
  const prisma = new PrismaService();
  const repository = new PrismaProductMediaRepository(prisma);
  let storeId: string;
  let productId: string;

  beforeAll(async () => {
    const store = await prisma.store.create({
      data: {
        name: 'Integration Test Store',
        domain: `test-${randomUUID()}.local`,
      },
    });
    storeId = store.id;

    const category = await prisma.category.create({
      data: { storeId, name: 'Scrubs', slug: 'scrubs' },
    });

    const product = await prisma.product.create({
      data: {
        storeId,
        name: 'Test Product',
        slug: 'test-product',
        sku: 'TEST-SKU',
        price: '100.00',
        categoryId: category.id,
      },
    });
    productId = product.id;
  });

  afterAll(async () => {
    await prisma.productMedia.deleteMany({ where: { productId } });
    await prisma.product.deleteMany({ where: { storeId } });
    await prisma.category.deleteMany({ where: { storeId } });
    await prisma.store.deleteMany({ where: { id: storeId } });
    await prisma.$disconnect();
  });

  it('replaces the media set and assigns sortOrder by array position', async () => {
    await repository.replaceForProduct(productId, [
      {
        type: 'IMAGE',
        url: 'https://example.com/cover.jpg',
        altText: 'Cover',
        isCover: true,
        colorId: null,
        framing: { ...DEFAULT_PHOTO_FRAMING },
      },
      {
        type: 'IMAGE',
        url: 'https://example.com/back.jpg',
        altText: 'Back',
        isCover: false,
        colorId: null,
        framing: { ...DEFAULT_PHOTO_FRAMING },
      },
      {
        type: 'VIDEO',
        url: 'https://example.com/demo.mp4',
        altText: null,
        isCover: false,
        colorId: null,
        framing: { ...DEFAULT_PHOTO_FRAMING },
      },
    ]);

    const items = await repository.listByProduct(productId);
    expect(items.map((i) => i.url)).toEqual([
      'https://example.com/cover.jpg',
      'https://example.com/back.jpg',
      'https://example.com/demo.mp4',
    ]);
    expect(items[0]?.isCover).toBe(true);
    expect(items[2]?.type).toBe('VIDEO');
    expect(items[2]?.altText).toBeNull();
  });

  it('fully replaces the set on a second call (not additive)', async () => {
    await repository.replaceForProduct(productId, [
      {
        type: 'IMAGE',
        url: 'https://example.com/only.jpg',
        altText: 'Only image',
        isCover: true,
        colorId: null,
        framing: { ...DEFAULT_PHOTO_FRAMING },
      },
    ]);

    const items = await repository.listByProduct(productId);
    expect(items).toHaveLength(1);
    expect(items[0]?.url).toBe('https://example.com/only.jpg');
  });

  it("keeps each photo's framing and finds the cover image by product", async () => {
    await repository.replaceForProduct(productId, [
      {
        type: 'IMAGE',
        url: 'https://example.com/side.jpg',
        altText: 'Side',
        isCover: false,
        colorId: null,
        framing: { zoom: 0.8, offsetX: 0, offsetY: 6.5 },
      },
      {
        type: 'IMAGE',
        url: 'https://example.com/front.jpg',
        altText: 'Front',
        isCover: true,
        colorId: null,
        framing: { zoom: 1.35, offsetX: -4.2, offsetY: 12 },
      },
    ]);

    const items = await repository.listByProduct(productId);
    expect(items.map((item) => item.framing)).toEqual([
      { zoom: 0.8, offsetX: 0, offsetY: 6.5 },
      { zoom: 1.35, offsetX: -4.2, offsetY: 12 },
    ]);

    const covers = await repository.listCoverImages([
      productId,
      'no-such-product',
    ]);
    expect(covers).toHaveLength(1);
    expect(covers[0]?.url).toBe('https://example.com/front.jpg');
    expect(covers[0]?.framing).toEqual({
      zoom: 1.35,
      offsetX: -4.2,
      offsetY: 12,
    });
  });
});

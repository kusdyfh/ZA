import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { PrismaProductOptionsRepository } from './prisma-product-options.repository';

describe('PrismaProductOptionsRepository (integration)', () => {
  const prisma = new PrismaService();
  const repository = new PrismaProductOptionsRepository(prisma);
  let storeId: string;
  let otherStoreId: string;
  let categoryId: string;
  const ids: Record<string, string> = {};

  /** A warehouse of the store with so many of a piece in it. */
  async function stock(
    variantId: string,
    quantity: number,
    isDefault: boolean,
  ): Promise<string> {
    const warehouse =
      (await prisma.warehouse.findFirst({ where: { storeId, isDefault } })) ??
      (await prisma.warehouse.create({
        data: { storeId, name: 'W', code: randomUUID(), isDefault },
      }));
    await prisma.variantStock.create({
      data: { variantId, warehouseId: warehouse.id, quantity },
    });
    return warehouse.id;
  }

  async function addProduct(name: string, store = storeId): Promise<string> {
    const product = await prisma.product.create({
      data: {
        storeId: store,
        name,
        slug: name,
        sku: name,
        price: '60000.00',
        currencyCode: 'IQD',
        categoryId,
      },
    });
    return product.id;
  }

  beforeAll(async () => {
    const [store, other] = await Promise.all(
      ['mine', 'other'].map((name) =>
        prisma.store.create({
          data: { name, domain: `test-${randomUUID()}.local` },
        }),
      ),
    );
    storeId = store!.id;
    otherStoreId = other!.id;
    const category = await prisma.category.create({
      data: { storeId, name: 'Scrubs', slug: 'scrubs' },
    });
    categoryId = category.id;

    const [pink, black] = await Promise.all(
      [
        ['بيبي بنك', '#EECED7'],
        ['اسود', '#000000'],
      ].map(([name, hexCode]) =>
        prisma.color.create({
          data: { storeId, name: name!, hexCode: hexCode! },
        }),
      ),
    );
    const [large, small] = await Promise.all(
      [
        ['L', 2],
        ['S', 1],
      ].map(([label, sortOrder]) =>
        prisma.size.create({
          data: {
            storeId,
            label: String(label),
            sortOrder: Number(sortOrder),
          },
        }),
      ),
    );
    Object.assign(ids, {
      pink: pink!.id,
      black: black!.id,
      large: large!.id,
      small: small!.id,
      full: await addProduct('full'),
      bare: await addProduct('bare'),
      foreign: await addProduct('foreign', otherStoreId),
    });

    // One at a time, so their creation order is certain.
    for (const [sku, colorId, sizeId, priceOverride] of [
      ['1', ids.black, ids.large, '65000.00'],
      ['2', ids.black, ids.small, null],
      ['3', ids.pink, ids.large, '0.00'],
    ] as const) {
      await prisma.productVariant.create({
        data: {
          storeId,
          productId: ids.full!,
          sku,
          colorId: colorId!,
          sizeId: sizeId!,
          priceOverride,
        },
      });
    }
    await prisma.productMedia.createMany({
      data: [
        ['VIDEO', 'clip.mp4', 0, null],
        ['IMAGE', 'second.jpg', 2, null],
        ['IMAGE', 'first.png', 1, ids.pink],
      ].map(([type, url, sortOrder, colorId]) => ({
        productId: ids.full!,
        type: type as 'IMAGE' | 'VIDEO',
        url: `https://cdn.test/${url}`,
        sortOrder: Number(sortOrder),
        colorId: colorId === null ? null : String(colorId),
      })),
    });
    await prisma.productColorNote.create({
      data: { productId: ids.full!, colorId: ids.pink!, note: 'طلب مسبق' },
    });
  });

  afterAll(async () => {
    const stores = { storeId: { in: [storeId, otherStoreId] } };
    await prisma.stockReservation.deleteMany({ where: { variant: stores } });
    await prisma.variantStock.deleteMany({ where: { variant: stores } });
    await prisma.warehouse.deleteMany({ where: stores });
    await prisma.productVariant.deleteMany({ where: stores });
    await prisma.product.deleteMany({ where: stores });
    await prisma.color.deleteMany({ where: stores });
    await prisma.size.deleteMany({ where: stores });
    await prisma.category.deleteMany({ where: stores });
    await prisma.store.deleteMany({
      where: { id: { in: [storeId, otherStoreId] } },
    });
    await prisma.$disconnect();
  });

  it('reads variants, colors, sizes, pictures and color notes of a product', async () => {
    const [options] = await repository.listByProducts(storeId, [ids.full!]);

    expect(
      options!.variants.map((variant) => [
        variant.colorId,
        variant.sizeId,
        variant.priceOverride?.toDecimalString() ?? null,
      ]),
    ).toEqual([
      [ids.black, ids.large, '65000.00'],
      [ids.black, ids.small, null],
      // A stored 0 is no price at all, never a free piece.
      [ids.pink, ids.large, null],
    ]);
    expect(options!.colors.map((color) => color.name)).toEqual([
      'اسود',
      'بيبي بنك',
    ]);
    expect(options!.sizes).toEqual([
      { id: ids.small, label: 'S' },
      { id: ids.large, label: 'L' },
    ]);
    expect(options!.photos).toEqual([
      { url: 'https://cdn.test/first.png', colorId: ids.pink },
      { url: 'https://cdn.test/second.jpg', colorId: null },
    ]);
    expect(options!.colorNotes).toEqual([
      { colorId: ids.pink, note: 'طلب مسبق' },
    ]);
  });

  it('says which pieces can be bought now', async () => {
    const variants = await prisma.productVariant.findMany({
      where: { productId: ids.full! },
      orderBy: { sku: 'asc' },
    });
    const [held, free, elsewhere] = variants.map((variant) => variant.id);
    const warehouseId = await stock(held!, 1, true);
    await stock(free!, 2, true);
    await stock(elsewhere!, 5, false);
    await prisma.stockReservation.createMany({
      data: [
        // The only one is in someone's checkout; of the two, one is.
        { variantId: held!, quantity: 1, status: 'ACTIVE' as const },
        { variantId: free!, quantity: 1, status: 'ACTIVE' as const },
        { variantId: free!, quantity: 9, status: 'RELEASED' as const },
      ].map((reservation) => ({
        ...reservation,
        warehouseId,
        cartId: 'cart',
        expiresAt: new Date(Date.now() + 60_000),
      })),
    });

    const [options] = await repository.listByProducts(storeId, [ids.full!]);
    expect(options!.variants.map((variant) => variant.inStock)).toEqual([
      false,
      true,
      false,
    ]);
  });

  it("reads many products at once, and never another store's", async () => {
    const found = await repository.listByProducts(storeId, [
      ids.bare!,
      ids.full!,
      ids.foreign!,
    ]);

    expect(found.map((options) => options.productId).sort()).toEqual(
      [ids.bare, ids.full].sort(),
    );
    const bare = found.find((options) => options.productId === ids.bare);
    expect(bare).toMatchObject({ variants: [], colors: [], photos: [] });
  });

  it('asks nothing when there is nothing to read', async () => {
    expect(await repository.listByProducts(storeId, [])).toEqual([]);
  });
});

import type { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { PrismaInstagramPostRepository } from './prisma-instagram-post.repository';

const FRAMING = { zoom: 1.25, offsetX: 0, offsetY: -12.5 };
const PICTURE = { bytes: Buffer.from('picture'), type: 'image/png' };

function setup() {
  const instagramPost = {
    findMany: jest.fn().mockResolvedValue([]),
    create: jest.fn().mockResolvedValue({ id: 'post1' }),
    updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
  };
  const prisma = {
    instagramPost,
    $transaction: (run: (tx: unknown) => Promise<void>) =>
      run({ instagramPost }),
  };
  return {
    instagramPost,
    repository: new PrismaInstagramPostRepository(
      prisma as unknown as PrismaService,
    ),
  };
}

describe('PrismaInstagramPostRepository — framing', () => {
  it('reads a picture’s framing from its columns, or null while they are empty', async () => {
    const { instagramPost, repository } = setup();
    const post = {
      id: 'post1',
      permalink: 'https://www.instagram.com/p/ABC/',
      createdAt: new Date('2026-12-26T10:00:00.000Z'),
    };
    instagramPost.findMany.mockResolvedValue([
      { ...post, ...FRAMING },
      { ...post, id: 'post2', zoom: null, offsetX: null, offsetY: null },
    ]);

    expect(await repository.list('store-1')).toEqual([
      { ...post, framing: FRAMING },
      { ...post, id: 'post2', framing: null },
    ]);
  });

  it('stores the framing with a new post, or leaves its columns empty', async () => {
    const { instagramPost, repository } = setup();
    const post = {
      permalink: 'https://www.instagram.com/p/ABC/',
      picture: PICTURE,
    };

    await repository.add('store-1', { ...post, framing: FRAMING }, 4);
    await repository.add('store-1', { ...post, framing: null }, 4);

    const stored = instagramPost.create.mock.calls.map(
      ([{ data }]: [{ data: Record<string, unknown> }]) => ({
        zoom: data.zoom,
        offsetX: data.offsetX,
        offsetY: data.offsetY,
      }),
    );
    expect(stored).toEqual([
      FRAMING,
      { zoom: undefined, offsetX: undefined, offsetY: undefined },
    ]);
  });

  it('changes the framing of the store’s own post only, and says if there was none', async () => {
    const { instagramPost, repository } = setup();

    expect(await repository.setFraming('store-1', 'post1', FRAMING)).toBe(true);
    expect(instagramPost.updateMany).toHaveBeenCalledWith({
      where: { id: 'post1', storeId: 'store-1' },
      data: FRAMING,
    });

    instagramPost.updateMany.mockResolvedValue({ count: 0 });
    expect(await repository.setFraming('store-1', 'post9', FRAMING)).toBe(
      false,
    );
  });
});

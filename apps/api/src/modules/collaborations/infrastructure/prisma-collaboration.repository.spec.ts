import type { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { PrismaCollaborationRepository } from './prisma-collaboration.repository';

const REQUEST = {
  email: 'sara@example.com',
  platform: 'instagram',
  username: 'sara.style',
  followers: 100_000,
} as const;

const RECORD = {
  id: 'request1',
  storeId: 'store-1',
  ...REQUEST,
  status: 'NEW',
  note: '',
  requestedAt: new Date('2026-12-26T10:00:00.000Z'),
};

function setup() {
  const collaborationRequest = {
    upsert: jest.fn().mockResolvedValue({ id: 'request1' }),
    findMany: jest.fn().mockResolvedValue([RECORD]),
    findFirst: jest.fn().mockResolvedValue(RECORD),
    count: jest.fn().mockResolvedValue(1),
    groupBy: jest.fn().mockResolvedValue([]),
    updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
  };
  const prisma = {
    collaborationRequest,
    $transaction: (reads: Promise<unknown>[]) => Promise.all(reads),
  };
  return {
    collaborationRequest,
    repository: new PrismaCollaborationRepository(
      prisma as unknown as PrismaService,
    ),
  };
}

describe('PrismaCollaborationRepository', () => {
  it('makes a repeated request new again, keeping staff’s note', async () => {
    const { collaborationRequest, repository } = setup();

    await repository.save('store-1', REQUEST);

    const [{ where, create, update }] = collaborationRequest.upsert.mock
      .calls[0] as [
      { where: unknown; create: unknown; update: Record<string, unknown> },
    ];
    expect(where).toEqual({
      storeId_email_platform_username: {
        storeId: 'store-1',
        email: 'sara@example.com',
        platform: 'instagram',
        username: 'sara.style',
      },
    });
    expect(create).toEqual({ storeId: 'store-1', ...REQUEST });
    expect(update).toEqual({
      followers: 100_000,
      status: 'NEW',
      requestedAt: expect.any(Date) as Date,
    });
  });

  it('lists the store’s requests without the store’s id', async () => {
    const { collaborationRequest, repository } = setup();

    const page = await repository.list({
      storeId: 'store-1',
      status: 'NEW',
      search: 'sara',
      order: 'mostFollowers',
      skip: 20,
      take: 20,
    });

    const { storeId: _storeId, ...shown } = RECORD;
    expect(page).toEqual({ collaborations: [shown], total: 1 });
    const where = {
      storeId: 'store-1',
      status: 'NEW',
      OR: [{ email: { contains: 'sara' } }, { username: { contains: 'sara' } }],
    };
    expect(collaborationRequest.findMany).toHaveBeenCalledWith({
      where,
      orderBy: [{ followers: 'desc' }, { requestedAt: 'desc' }, { id: 'asc' }],
      skip: 20,
      take: 20,
    });
    expect(collaborationRequest.count).toHaveBeenCalledWith({ where });
  });

  it('counts a status nobody has as zero', async () => {
    const { collaborationRequest, repository } = setup();
    collaborationRequest.groupBy.mockResolvedValue([
      { status: 'NEW', _count: { _all: 3 } },
      { status: 'DECLINED', _count: { _all: 1 } },
    ]);

    expect(await repository.counts('store-1')).toEqual({
      NEW: 3,
      CONTACTED: 0,
      AGREED: 0,
      DECLINED: 1,
    });
  });

  it('changes and deletes the store’s own requests only', async () => {
    const { collaborationRequest, repository } = setup();
    const where = { id: 'request1', storeId: 'store-1' };

    await repository.update('store-1', 'request1', { note: 'Two stories' });
    expect(collaborationRequest.updateMany).toHaveBeenCalledWith({
      where,
      data: { status: undefined, note: 'Two stories' },
    });
    expect(await repository.remove('store-1', 'request1')).toBe(true);
    expect(collaborationRequest.deleteMany).toHaveBeenCalledWith({ where });

    collaborationRequest.updateMany.mockResolvedValue({ count: 0 });
    collaborationRequest.deleteMany.mockResolvedValue({ count: 0 });
    expect(await repository.update('store-1', 'other', {})).toBeNull();
    expect(await repository.remove('store-1', 'other')).toBe(false);
  });
});

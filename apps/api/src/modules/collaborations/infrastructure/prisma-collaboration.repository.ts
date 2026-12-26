import { Injectable } from '@nestjs/common';
import type {
  CollaborationRequest as CollaborationRecord,
  Prisma,
} from '@prisma/client';
import type {
  CollaborationRequest,
  CollaborationStatus,
  FollowerRange,
  SocialPlatform,
} from '@za/shared';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import type {
  Collaboration,
  CollaborationCounts,
  CollaborationQuery,
  CollaborationRepository,
} from '../domain/collaboration.repository';

/** Only `save` writes these columns, from a request that was read and checked. */
const toCollaboration = (record: CollaborationRecord): Collaboration => ({
  id: record.id,
  email: record.email,
  platform: record.platform as SocialPlatform,
  username: record.username,
  followers: record.followers as FollowerRange,
  status: record.status,
  note: record.note,
  requestedAt: record.requestedAt,
});

/** Each ends on the id, so no request shows on two pages or on none. */
const ORDER: Record<
  CollaborationQuery['order'],
  Prisma.CollaborationRequestOrderByWithRelationInput[]
> = {
  newest: [{ requestedAt: 'desc' }, { id: 'asc' }],
  mostFollowers: [
    { followers: 'desc' },
    { requestedAt: 'desc' },
    { id: 'asc' },
  ],
};

@Injectable()
export class PrismaCollaborationRepository implements CollaborationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(
    storeId: string,
    { email, platform, username, followers }: CollaborationRequest,
  ): Promise<void> {
    await this.prisma.collaborationRequest.upsert({
      where: {
        storeId_email_platform_username: { storeId, email, platform, username },
      },
      create: { storeId, email, platform, username, followers },
      update: { followers, status: 'NEW', requestedAt: new Date() },
      select: { id: true },
    });
  }

  async list({
    storeId,
    status,
    search,
    order,
    skip,
    take,
  }: CollaborationQuery): Promise<{
    collaborations: Collaboration[];
    total: number;
  }> {
    const where: Prisma.CollaborationRequestWhereInput = {
      storeId,
      status,
      ...(search && {
        OR: [
          { email: { contains: search } },
          { username: { contains: search } },
        ],
      }),
    };
    const [records, total] = await this.prisma.$transaction([
      this.prisma.collaborationRequest.findMany({
        where,
        orderBy: ORDER[order],
        skip,
        take,
      }),
      this.prisma.collaborationRequest.count({ where }),
    ]);
    return { collaborations: records.map(toCollaboration), total };
  }

  async counts(storeId: string): Promise<CollaborationCounts> {
    const groups = await this.prisma.collaborationRequest.groupBy({
      by: ['status'],
      where: { storeId },
      _count: { _all: true },
    });
    const counts: CollaborationCounts = {
      NEW: 0,
      CONTACTED: 0,
      AGREED: 0,
      DECLINED: 0,
    };
    for (const { status, _count } of groups) counts[status] = _count._all;
    return counts;
  }

  async update(
    storeId: string,
    id: string,
    changes: { status?: CollaborationStatus; note?: string },
  ): Promise<Collaboration | null> {
    const { count } = await this.prisma.collaborationRequest.updateMany({
      where: { id, storeId },
      data: { status: changes.status, note: changes.note },
    });
    if (count === 0) return null;
    const record = await this.prisma.collaborationRequest.findFirst({
      where: { id, storeId },
    });
    return record && toCollaboration(record);
  }

  async remove(storeId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.collaborationRequest.deleteMany({
      where: { id, storeId },
    });
    return count > 0;
  }
}

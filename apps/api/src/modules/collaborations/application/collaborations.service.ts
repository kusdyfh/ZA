import { Inject, Injectable } from '@nestjs/common';
import { readCollaborationRequest } from '@za/shared';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import type { PaginatedResult } from '../../../shared/pagination/paginate';
import {
  CollaborationNotFoundError,
  InvalidCollaborationRequestError,
} from '../domain/collaboration.errors';
import {
  COLLABORATION_REPOSITORY,
  type Collaboration,
  type CollaborationCounts,
  type CollaborationRepository,
} from '../domain/collaboration.repository';
import type {
  ListCollaborationsQueryDto,
  RequestCollaborationDto,
  UpdateCollaborationDto,
} from './collaborations.dto';

/** People with an audience who asked to be contacted about advertising. */
@Injectable()
export class CollaborationsService {
  constructor(
    @Inject(COLLABORATION_REPOSITORY)
    private readonly repository: CollaborationRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async request(input: RequestCollaborationDto): Promise<void> {
    const { request, invalid } = readCollaborationRequest(input);
    if (!request) {
      throw new InvalidCollaborationRequestError(invalid);
    }
    await this.repository.save(
      await this.storeContext.getCurrentStoreId(),
      request,
    );
  }

  async list({
    status,
    search = '',
    sort,
    page = 1,
    limit = 20,
  }: ListCollaborationsQueryDto): Promise<PaginatedResult<Collaboration>> {
    const { collaborations, total } = await this.repository.list({
      storeId: await this.storeContext.getCurrentStoreId(),
      status,
      // Usernames are stored without the @ staff may type.
      search: search.trim().replace(/^@/, '').toLowerCase(),
      order: sort === 'followers:desc' ? 'mostFollowers' : 'newest',
      skip: (page - 1) * limit,
      take: limit,
    });
    return {
      data: collaborations,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async counts(): Promise<CollaborationCounts> {
    return this.repository.counts(await this.storeContext.getCurrentStoreId());
  }

  async update(
    id: string,
    { status, note }: UpdateCollaborationDto,
  ): Promise<Collaboration> {
    const updated = await this.repository.update(
      await this.storeContext.getCurrentStoreId(),
      id,
      { status, note: note?.trim() },
    );
    if (!updated) {
      throw new CollaborationNotFoundError();
    }
    return updated;
  }

  async remove(id: string): Promise<void> {
    const storeId = await this.storeContext.getCurrentStoreId();
    if (!(await this.repository.remove(storeId, id))) {
      throw new CollaborationNotFoundError();
    }
  }
}

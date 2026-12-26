import type { CollaborationRequest, CollaborationStatus } from '@za/shared';

export const COLLABORATION_REPOSITORY = Symbol('COLLABORATION_REPOSITORY');

/** A request as staff follow it up. */
export interface Collaboration extends CollaborationRequest {
  id: string;
  status: CollaborationStatus;
  /** What staff wrote about it, or empty. */
  note: string;
  requestedAt: Date;
}

export interface CollaborationQuery {
  storeId: string;
  /** Every status when left out. */
  status?: CollaborationStatus;
  /** Part of an email or a username, lowercase; empty finds all. */
  search: string;
  order: 'newest' | 'mostFollowers';
  skip: number;
  take: number;
}

export type CollaborationCounts = Record<CollaborationStatus, number>;

export interface CollaborationRepository {
  /**
   * Adds a request. The same email and account again doesn't add a second
   * one: the first counts as new again, with staff's note still on it.
   */
  save(storeId: string, request: CollaborationRequest): Promise<void>;
  list(
    query: CollaborationQuery,
  ): Promise<{ collaborations: Collaboration[]; total: number }>;
  counts(storeId: string): Promise<CollaborationCounts>;
  /** Null when the store has no such request. */
  update(
    storeId: string,
    id: string,
    changes: { status?: CollaborationStatus; note?: string },
  ): Promise<Collaboration | null>;
  /** False when the store has no such request. */
  remove(storeId: string, id: string): Promise<boolean>;
}

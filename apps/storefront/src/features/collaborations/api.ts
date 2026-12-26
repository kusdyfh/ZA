import type { CollaborationRequest } from '@za/shared';
import { apiFetch } from '@/lib/api/client';

/** Puts someone on staff's list of people to contact about advertising. */
export function sendCollaborationRequest({
  email,
  platform,
  username,
  followers,
}: CollaborationRequest): Promise<void> {
  return apiFetch('/storefront/collaborations', {
    method: 'POST',
    auth: false,
    body: { email, platform, account: username, followers },
  });
}

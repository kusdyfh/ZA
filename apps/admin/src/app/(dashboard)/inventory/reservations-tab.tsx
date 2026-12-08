'use client';

import { useState } from 'react';
import { Badge, Button, Callout, Card, Input, Text, useToast } from '@za/ui';
import {
  useConfirmReservationMutation,
  useExpireDueReservationsMutation,
  useReleaseReservationMutation,
  useStockReservationQuery,
} from '@/features/inventory/api';
import {
  commonMessages,
  labelFor,
  useApiErrorMessage,
  useFormat,
  useMessages,
} from '@/lib/i18n';
import { inventoryMessages } from './inventory-messages';

const STATUS_TONE: Record<string, 'neutral' | 'success' | 'danger' | 'info'> = {
  ACTIVE: 'info',
  PENDING: 'info',
  CONFIRMED: 'success',
  RELEASED: 'neutral',
  EXPIRED: 'danger',
};

export function ReservationsTab() {
  const [reservationId, setReservationId] = useState('');
  const [lookedUpId, setLookedUpId] = useState('');
  const { showToast } = useToast();
  const m = useMessages(inventoryMessages);
  const common = useMessages(commonMessages);
  const format = useFormat();
  const describeError = useApiErrorMessage();

  const reservationQuery = useStockReservationQuery(
    lookedUpId,
    Boolean(lookedUpId),
  );
  const confirmMutation = useConfirmReservationMutation();
  const releaseMutation = useReleaseReservationMutation();
  const expireDueMutation = useExpireDueReservationsMutation();

  async function handleConfirm() {
    try {
      await confirmMutation.mutateAsync(lookedUpId);
      showToast({ tone: 'success', title: m.reservationConfirmed });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotConfirmReservation,
        description: describeError(error),
      });
    }
  }

  async function handleRelease() {
    try {
      await releaseMutation.mutateAsync(lookedUpId);
      showToast({ tone: 'success', title: m.reservationReleased });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotReleaseReservation,
        description: describeError(error),
      });
    }
  }

  async function handleExpireDue() {
    try {
      const result = await expireDueMutation.mutateAsync();
      showToast({
        tone: 'success',
        title: m.expiredCount(result.expiredCount),
      });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotExpire,
        description: describeError(error),
      });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Callout>{m.reservationsCallout}</Callout>
      <div className="flex flex-wrap items-end gap-3">
        <Input
          label={m.reservationId}
          dir="ltr"
          value={reservationId}
          onChange={(event) => setReservationId(event.target.value)}
          className="max-w-md"
        />
        <Button
          onClick={() => setLookedUpId(reservationId.trim())}
          disabled={!reservationId.trim()}
        >
          {m.lookUp}
        </Button>
        <Button
          variant="outline"
          isLoading={expireDueMutation.isPending}
          onClick={handleExpireDue}
        >
          {m.expireAllDue}
        </Button>
      </div>

      {lookedUpId && reservationQuery.isError && (
        <Text className="text-danger-500">{m.reservationNotFound}</Text>
      )}

      {lookedUpId && reservationQuery.data && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-4">
              <div>
                <Text size="sm" muted>
                  {common.fields.status}
                </Text>
                <Badge
                  tone={STATUS_TONE[reservationQuery.data.status] ?? 'neutral'}
                >
                  {labelFor(m.reservationStatus, reservationQuery.data.status)}
                </Badge>
              </div>
              <div>
                <Text size="sm" muted>
                  {common.fields.quantity}
                </Text>
                <p className="font-medium text-neutral-900 dark:text-neutral-50">
                  {reservationQuery.data.quantity}
                </p>
              </div>
              <div>
                <Text size="sm" muted>
                  {m.expiresAt}
                </Text>
                <p className="font-medium text-neutral-900 dark:text-neutral-50">
                  {format.dateTime(reservationQuery.data.expiresAt)}
                </p>
              </div>
              <div>
                <Text size="sm" muted>
                  {m.cartId}
                </Text>
                <p className="font-mono text-xs text-neutral-700 dark:text-neutral-300">
                  {reservationQuery.data.cartId}
                </p>
              </div>
            </div>
            {/* The API calls an open reservation ACTIVE; PENDING is the older name. */}
            {(reservationQuery.data.status === 'ACTIVE' ||
              reservationQuery.data.status === 'PENDING') && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  isLoading={confirmMutation.isPending}
                  onClick={handleConfirm}
                >
                  {common.actions.confirm}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  isLoading={releaseMutation.isPending}
                  onClick={handleRelease}
                >
                  {m.release}
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

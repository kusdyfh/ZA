'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { PackagePlus, Settings2, Undo2, Wrench } from 'lucide-react';
import {
  Badge,
  Button,
  Callout,
  Card,
  DataTable,
  Dialog,
  Input,
  Select,
  Text,
  useToast,
} from '@za/ui';
import {
  type AdjustReason,
  type ReturnDisposition,
  type StockMovement,
  useAdjustStockMutation,
  useReceiveStockMutation,
  useReturnStockMutation,
  useSetLowStockThresholdMutation,
  useVariantMovementsQuery,
  useVariantStockQuery,
} from '@/features/inventory/api';
import {
  commonMessages,
  labelFor,
  useApiErrorMessage,
  useFormat,
  useMessages,
} from '@/lib/i18n';
import { inventoryMessages } from './inventory-messages';

const ADJUST_REASONS: AdjustReason[] = [
  'STOCKTAKE_CORRECTION',
  'DAMAGED',
  'FOUND',
  'OTHER',
];
const RETURN_DISPOSITIONS: ReturnDisposition[] = ['RESELLABLE', 'DAMAGED'];

const receiveSchema = z.object({
  quantity: z.coerce.number().int().positive(),
  note: z.string().optional(),
});
function buildAdjustSchema(quantityNotZero: string) {
  return z.object({
    quantity: z.coerce
      .number()
      .int()
      .refine((value) => value !== 0, quantityNotZero),
    reason: z.enum(['STOCKTAKE_CORRECTION', 'DAMAGED', 'FOUND', 'OTHER']),
    note: z.string().optional(),
  });
}
const returnSchema = z.object({
  quantity: z.coerce.number().int().positive(),
  disposition: z.enum(['RESELLABLE', 'DAMAGED']),
  note: z.string().optional(),
});
const thresholdSchema = z.object({
  threshold: z.coerce.number().int().min(0).optional(),
});

export function StockTab() {
  const [lookedUpVariantId, setLookedUpVariantId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [activeDialog, setActiveDialog] = useState<
    'receive' | 'adjust' | 'return' | 'threshold' | null
  >(null);
  const { showToast } = useToast();
  const m = useMessages(inventoryMessages);
  const common = useMessages(commonMessages);
  const format = useFormat();
  const describeError = useApiErrorMessage();
  const adjustSchema = useMemo(() => buildAdjustSchema(m.quantityNotZero), [m]);

  const stockQuery = useVariantStockQuery(
    lookedUpVariantId,
    warehouseId || undefined,
  );
  const movementsQuery = useVariantMovementsQuery(lookedUpVariantId);
  const receiveMutation = useReceiveStockMutation();
  const adjustMutation = useAdjustStockMutation();
  const returnMutation = useReturnStockMutation();
  const thresholdMutation = useSetLowStockThresholdMutation();

  const receiveForm = useForm<z.infer<typeof receiveSchema>>({
    resolver: zodResolver(receiveSchema),
  });
  const adjustForm = useForm<z.infer<ReturnType<typeof buildAdjustSchema>>>({
    resolver: zodResolver(adjustSchema),
  });
  const returnForm = useForm<z.infer<typeof returnSchema>>({
    resolver: zodResolver(returnSchema),
  });
  const thresholdForm = useForm<z.infer<typeof thresholdSchema>>({
    resolver: zodResolver(thresholdSchema),
  });

  function lookUp() {
    setLookedUpVariantId(variantId.trim());
  }

  const onReceive = receiveForm.handleSubmit(async (values) => {
    try {
      await receiveMutation.mutateAsync({
        variantId: lookedUpVariantId,
        warehouseId: warehouseId || undefined,
        ...values,
      });
      showToast({ tone: 'success', title: m.stockReceived });
      setActiveDialog(null);
      receiveForm.reset();
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotReceive,
        description: describeError(error),
      });
    }
  });

  const onAdjust = adjustForm.handleSubmit(async (values) => {
    try {
      await adjustMutation.mutateAsync({
        variantId: lookedUpVariantId,
        warehouseId: warehouseId || undefined,
        ...values,
      });
      showToast({ tone: 'success', title: m.stockAdjusted });
      setActiveDialog(null);
      adjustForm.reset();
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotAdjust,
        description: describeError(error),
      });
    }
  });

  const onReturn = returnForm.handleSubmit(async (values) => {
    try {
      await returnMutation.mutateAsync({
        variantId: lookedUpVariantId,
        warehouseId: warehouseId || undefined,
        ...values,
      });
      showToast({ tone: 'success', title: m.returnProcessed });
      setActiveDialog(null);
      returnForm.reset();
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotProcessReturn,
        description: describeError(error),
      });
    }
  });

  const onSetThreshold = thresholdForm.handleSubmit(async (values) => {
    try {
      await thresholdMutation.mutateAsync({
        variantId: lookedUpVariantId,
        warehouseId: warehouseId || undefined,
        threshold: values.threshold ?? null,
      });
      showToast({ tone: 'success', title: m.thresholdUpdated });
      setActiveDialog(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotUpdateThreshold,
        description: describeError(error),
      });
    }
  });

  return (
    <div className="flex flex-col gap-4">
      <Callout>{m.stockCallout}</Callout>
      <div className="flex flex-wrap items-end gap-3">
        <Input
          label={m.variantId}
          dir="ltr"
          value={variantId}
          onChange={(event) => setVariantId(event.target.value)}
          className="max-w-md"
          placeholder={m.pasteVariantId}
        />
        <Input
          label={m.warehouseIdOptional}
          dir="ltr"
          value={warehouseId}
          onChange={(event) => setWarehouseId(event.target.value)}
          className="max-w-xs"
          placeholder={m.defaultWarehouse}
        />
        <Button onClick={lookUp} disabled={!variantId.trim()}>
          {m.lookUp}
        </Button>
      </div>

      {lookedUpVariantId && (
        <>
          {stockQuery.isError ? (
            <Text className="text-danger-500">{m.stockNotFound}</Text>
          ) : (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex gap-8">
                  <div>
                    <Text size="sm" muted>
                      {m.onHand}
                    </Text>
                    <p className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-50">
                      {stockQuery.data?.quantity ?? '—'}
                    </p>
                  </div>
                  <div>
                    <Text size="sm" muted>
                      {m.available}
                    </Text>
                    <p className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-50">
                      {stockQuery.data?.available ?? '—'}
                    </p>
                  </div>
                  <div>
                    <Text size="sm" muted>
                      {m.threshold}
                    </Text>
                    <p className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-50">
                      {stockQuery.data?.lowStockThreshold ?? '—'}
                    </p>
                  </div>
                  {stockQuery.data?.isLowStock && (
                    <Badge tone="warning">{m.lowStock}</Badge>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    leadingIcon={<PackagePlus className="h-4 w-4" />}
                    onClick={() => setActiveDialog('receive')}
                  >
                    {m.receive}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    leadingIcon={<Wrench className="h-4 w-4" />}
                    onClick={() => setActiveDialog('adjust')}
                  >
                    {m.adjust}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    leadingIcon={<Undo2 className="h-4 w-4" />}
                    onClick={() => setActiveDialog('return')}
                  >
                    {m.return}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    leadingIcon={<Settings2 className="h-4 w-4" />}
                    onClick={() => setActiveDialog('threshold')}
                  >
                    {m.threshold}
                  </Button>
                </div>
              </div>
            </Card>
          )}

          <Text size="sm" className="mt-2 font-medium">
            {m.movementHistory}
          </Text>
          <DataTable
            columns={[
              {
                key: 'type',
                header: m.type,
                render: (row: StockMovement) =>
                  labelFor(m.movementType, row.type),
              },
              {
                key: 'quantity',
                header: common.fields.quantity,
                align: 'right',
                render: (row: StockMovement) => row.quantity,
              },
              {
                key: 'resultingStock',
                header: m.resultingStock,
                align: 'right',
                render: (row: StockMovement) => row.resultingStock,
              },
              {
                key: 'reason',
                header: common.fields.reason,
                render: (row: StockMovement) =>
                  row.reason ? labelFor(m.adjustReason, row.reason) : '—',
              },
              {
                key: 'note',
                header: common.fields.note,
                render: (row: StockMovement) => row.note ?? '—',
              },
              {
                key: 'createdAt',
                header: m.when,
                render: (row: StockMovement) => format.dateTime(row.createdAt),
              },
            ]}
            rows={movementsQuery.data ?? []}
            rowKey={(row) => row.id}
            isLoading={movementsQuery.isLoading}
            emptyTitle={m.noMovements}
          />
        </>
      )}

      <Dialog
        open={activeDialog === 'receive'}
        onClose={() => setActiveDialog(null)}
        title={m.receiveStock}
      >
        <form className="flex flex-col gap-4" onSubmit={onReceive} noValidate>
          <Input
            label={common.fields.quantity}
            type="number"
            errorText={receiveForm.formState.errors.quantity?.message}
            {...receiveForm.register('quantity')}
          />
          <Input label={m.noteOptional} {...receiveForm.register('note')} />
          <Button
            type="submit"
            isLoading={receiveMutation.isPending}
            className="self-end"
          >
            {m.receive}
          </Button>
        </form>
      </Dialog>

      <Dialog
        open={activeDialog === 'adjust'}
        onClose={() => setActiveDialog(null)}
        title={m.adjustStock}
      >
        <form className="flex flex-col gap-4" onSubmit={onAdjust} noValidate>
          <Input
            label={m.adjustQuantity}
            type="number"
            errorText={adjustForm.formState.errors.quantity?.message}
            {...adjustForm.register('quantity')}
          />
          <Select
            label={common.fields.reason}
            options={ADJUST_REASONS.map((value) => ({
              value,
              label: labelFor(m.adjustReason, value),
            }))}
            {...adjustForm.register('reason')}
          />
          <Input label={m.noteOptional} {...adjustForm.register('note')} />
          <Button
            type="submit"
            isLoading={adjustMutation.isPending}
            className="self-end"
          >
            {m.adjust}
          </Button>
        </form>
      </Dialog>

      <Dialog
        open={activeDialog === 'return'}
        onClose={() => setActiveDialog(null)}
        title={m.processAReturn}
      >
        <form className="flex flex-col gap-4" onSubmit={onReturn} noValidate>
          <Input
            label={common.fields.quantity}
            type="number"
            errorText={returnForm.formState.errors.quantity?.message}
            {...returnForm.register('quantity')}
          />
          <Select
            label={m.disposition}
            options={RETURN_DISPOSITIONS.map((value) => ({
              value,
              label: labelFor(m.returnDisposition, value),
            }))}
            {...returnForm.register('disposition')}
          />
          <Input label={m.noteOptional} {...returnForm.register('note')} />
          <Button
            type="submit"
            isLoading={returnMutation.isPending}
            className="self-end"
          >
            {m.processReturn}
          </Button>
        </form>
      </Dialog>

      <Dialog
        open={activeDialog === 'threshold'}
        onClose={() => setActiveDialog(null)}
        title={m.setThreshold}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={onSetThreshold}
          noValidate
        >
          <Input
            label={m.threshold}
            type="number"
            helperText={m.thresholdHelper}
            {...thresholdForm.register('threshold')}
          />
          <Button
            type="submit"
            isLoading={thresholdMutation.isPending}
            className="self-end"
          >
            {common.actions.save}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}

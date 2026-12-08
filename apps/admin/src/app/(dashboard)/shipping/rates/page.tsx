'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Plus, Pencil } from 'lucide-react';
import {
  Button,
  DataTable,
  Dialog,
  ErrorState,
  Input,
  Select,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import {
  useShippingMethodsQuery,
  useShippingZonesQuery,
  useSetShippingRateMutation,
  useShippingRatesQuery,
} from '@/features/shipping/api';
import type { ShippingRate } from '@/features/shipping/types';
import { shippingMessages } from '@/features/shipping/messages';
import {
  commonMessages,
  useApiErrorMessage,
  useFormat,
  useLocale,
  useMessages,
} from '@/lib/i18n';

function buildRateSchema(m: (typeof shippingMessages)['en']) {
  return z.object({
    zoneId: z.string().min(1, m.zoneRequired),
    methodId: z.string().min(1, m.methodRequired),
    fee: z.coerce.number().min(0, m.zeroOrMore),
    freeShippingThreshold: z.coerce
      .number()
      .positive()
      .optional()
      .or(z.literal('').transform(() => undefined)),
  });
}

type RateFormValues = z.infer<ReturnType<typeof buildRateSchema>>;

export default function ShippingRatesPage() {
  const { data: rates, isLoading, isError } = useShippingRatesQuery();
  const { data: zones } = useShippingZonesQuery();
  const { data: methods } = useShippingMethodsQuery();
  const setRateMutation = useSetShippingRateMutation();
  const { showToast } = useToast();
  const m = useMessages(shippingMessages);
  const common = useMessages(commonMessages);
  const format = useFormat();
  const { locale } = useLocale();
  // English keeps the raw amounts it has always shown; Arabic groups the digits.
  const amount = (value: number | string) =>
    locale === 'ar' ? format.number(value) : value;
  const describeError = useApiErrorMessage();
  const rateSchema = useMemo(() => buildRateSchema(m), [m]);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRate, setEditingRate] = useState<ShippingRate | null>(null);

  const zoneNameById = useMemo(
    () => new Map((zones ?? []).map((zone) => [zone.id, zone.name])),
    [zones],
  );
  const methodNameById = useMemo(
    () => new Map((methods ?? []).map((method) => [method.id, method.name])),
    [methods],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RateFormValues>({ resolver: zodResolver(rateSchema) });

  function openCreate() {
    setEditingRate(null);
    reset({
      zoneId: '',
      methodId: '',
      fee: 0,
      freeShippingThreshold: undefined,
    });
    setIsFormOpen(true);
  }

  function openEdit(rate: ShippingRate) {
    setEditingRate(rate);
    reset({
      zoneId: rate.zoneId,
      methodId: rate.methodId,
      fee: rate.fee,
      freeShippingThreshold: rate.freeShippingThreshold ?? undefined,
    });
    setIsFormOpen(true);
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      await setRateMutation.mutateAsync(values);
      showToast({ tone: 'success', title: m.rateSaved });
      setIsFormOpen(false);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotSaveRate,
        description: describeError(error),
      });
    }
  });

  if (isError) {
    return <ErrorState />;
  }

  return (
    <div>
      <PageHeader
        title={m.ratesTitle}
        description={m.ratesDescription}
        action={
          <Button
            leadingIcon={<Plus className="h-4 w-4" />}
            onClick={openCreate}
          >
            {m.setRate}
          </Button>
        }
      />
      <DataTable
        columns={[
          {
            key: 'zone',
            header: m.zone,
            render: (row: ShippingRate) =>
              zoneNameById.get(row.zoneId) ?? row.zoneId,
          },
          {
            key: 'method',
            header: m.method,
            render: (row: ShippingRate) =>
              methodNameById.get(row.methodId) ?? row.methodId,
          },
          {
            key: 'fee',
            header: m.fee,
            align: 'right',
            render: (row: ShippingRate) => amount(row.fee),
          },
          {
            key: 'freeShippingThreshold',
            header: m.freeShippingOver,
            align: 'right',
            render: (row: ShippingRate) =>
              row.freeShippingThreshold != null
                ? amount(row.freeShippingThreshold)
                : common.none,
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: ShippingRate) => (
              <button
                type="button"
                aria-label={m.editRate}
                onClick={() => openEdit(row)}
                className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            ),
          },
        ]}
        rows={rates ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyTitle={m.noRates}
        emptyDescription={m.noRatesDescription}
        emptyAction={<Button onClick={openCreate}>{m.setRate}</Button>}
      />

      <Dialog
        open={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingRate ? m.editShippingRate : m.setShippingRate}
      >
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <Select
            label={m.zone}
            placeholder={m.chooseZone}
            options={(zones ?? []).map((zone) => ({
              value: zone.id,
              label: zone.name,
            }))}
            errorText={errors.zoneId?.message}
            {...register('zoneId')}
          />
          <Select
            label={m.method}
            placeholder={m.chooseMethod}
            options={(methods ?? []).map((method) => ({
              value: method.id,
              label: method.name,
            }))}
            errorText={errors.methodId?.message}
            {...register('methodId')}
          />
          <Input
            label={m.fee}
            type="number"
            errorText={errors.fee?.message}
            {...register('fee')}
          />
          <Input
            label={m.freeThresholdOptional}
            type="number"
            helperText={m.freeThresholdHelper}
            errorText={errors.freeShippingThreshold?.message}
            {...register('freeShippingThreshold')}
          />
          <Button
            type="submit"
            isLoading={setRateMutation.isPending}
            className="self-end"
          >
            {common.actions.save}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}

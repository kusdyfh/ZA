'use client';

import { useId, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Plus, Pencil } from 'lucide-react';
import {
  Badge,
  Button,
  Callout,
  Checkbox,
  DataTable,
  Dialog,
  ErrorState,
  Input,
  Switch,
  useToast,
} from '@za/ui';
import { IRAQ_GOVERNORATE_NAMES } from '@za/shared';
import { PageHeader } from '@/components/page-header';
import {
  type ShippingZoneValues,
  useCreateShippingZoneMutation,
  useShippingMethodsQuery,
  useShippingRatesQuery,
  useShippingZonesQuery,
  useUpdateShippingZoneMutation,
} from '@/features/shipping/api';
import {
  checkoutRate,
  splitZoneGovernorates,
  uncoveredGovernorates,
  zoneFeeRate,
} from '@/features/shipping/coverage';
import type {
  ShippingMethod,
  ShippingRate,
  ShippingZone,
} from '@/features/shipping/types';
import { shippingMessages } from '@/features/shipping/messages';
import {
  commonMessages,
  labelFor,
  useApiErrorMessage,
  useFormat,
  useMessages,
} from '@/lib/i18n';

const AMOUNT_PATTERN = /^\d+(\.\d+)?$/;

function buildZoneSchema(m: (typeof shippingMessages)['en']) {
  return z.object({
    name: z.string().trim().min(1, m.nameRequired),
    governorates: z.array(z.string()).min(1, m.governoratesRequired),
    fee: z
      .string()
      .trim()
      .min(1, m.deliveryFeeRequired)
      .refine((value) => AMOUNT_PATTERN.test(value), m.zeroOrMore),
    freeShippingThreshold: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === '' || (AMOUNT_PATTERN.test(value) && Number(value) > 0),
        m.mustBePositive,
      ),
    isActive: z.boolean().optional(),
  });
}

type ZoneFormValues = z.infer<ReturnType<typeof buildZoneSchema>>;

/** What the API gets from the form: governorates under the checkout's names, the fee as numbers. */
function toZoneValues(values: ZoneFormValues): ShippingZoneValues & {
  name: string;
  governorates: string[];
} {
  return {
    name: values.name.trim(),
    governorates: values.governorates,
    fee: Number(values.fee),
    freeShippingThreshold: values.freeShippingThreshold
      ? Number(values.freeShippingThreshold)
      : null,
  };
}

function ZoneForm({
  defaultValues,
  unknownGovernorates = [],
  showActiveToggle,
  onSubmit,
  isSubmitting,
}: {
  defaultValues?: Partial<ZoneFormValues>;
  /** Names saved on the zone that are no governorate; dropped on save. */
  unknownGovernorates?: string[];
  showActiveToggle?: boolean;
  onSubmit: (values: ZoneFormValues) => Promise<void>;
  isSubmitting: boolean;
}) {
  const m = useMessages(shippingMessages);
  const common = useMessages(commonMessages);
  const zoneSchema = useMemo(() => buildZoneSchema(m), [m]);
  const formId = useId();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ZoneFormValues>({
    resolver: zodResolver(zoneSchema),
    defaultValues: {
      governorates: [],
      fee: '',
      freeShippingThreshold: '',
      ...defaultValues,
    },
  });
  const chosen = watch('governorates') ?? [];

  function choose(next: string[]) {
    // Kept in the checkout's order, whatever order they were ticked in.
    setValue(
      'governorates',
      IRAQ_GOVERNORATE_NAMES.filter((name) => next.includes(name)),
      { shouldValidate: true, shouldDirty: true },
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <Input
        label={common.fields.name}
        errorText={errors.name?.message}
        {...register('name')}
      />

      <div
        role="group"
        aria-labelledby={`${formId}-governorates`}
        className="flex flex-col gap-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            id={`${formId}-governorates`}
            className="text-sm font-medium text-neutral-800 dark:text-neutral-200"
          >
            {m.governorates}
          </span>
          <div className="flex items-center gap-1 text-xs">
            <span className="text-neutral-500 dark:text-neutral-400">
              {m.governoratesChosen(
                chosen.length,
                IRAQ_GOVERNORATE_NAMES.length,
              )}
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => choose([...IRAQ_GOVERNORATE_NAMES])}
            >
              {m.selectAll}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => choose([])}
            >
              {m.clearAll}
            </Button>
          </div>
        </div>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {m.governoratesHelper}
        </p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-md border border-neutral-200 p-3 sm:grid-cols-3 dark:border-neutral-700">
          {IRAQ_GOVERNORATE_NAMES.map((name) => (
            <Checkbox
              key={name}
              label={labelFor(common.governorate, name)}
              checked={chosen.includes(name)}
              onChange={(event) =>
                choose(
                  event.target.checked
                    ? [...chosen, name]
                    : chosen.filter((item) => item !== name),
                )
              }
            />
          ))}
        </div>
        {errors.governorates?.message && (
          <p className="text-danger-500 text-xs">
            {errors.governorates.message}
          </p>
        )}
        {unknownGovernorates.length > 0 && (
          <p className="text-warning-500 text-xs">
            {m.unknownGovernorates(
              unknownGovernorates.join(common.listSeparator),
            )}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          type="number"
          min={0}
          inputMode="decimal"
          dir="ltr"
          label={m.deliveryFee}
          helperText={m.deliveryFeeHelper}
          errorText={errors.fee?.message}
          {...register('fee')}
        />
        <Input
          type="number"
          min={0}
          inputMode="decimal"
          dir="ltr"
          label={m.freeOverOptional}
          helperText={m.freeOverHelper}
          errorText={errors.freeShippingThreshold?.message}
          {...register('freeShippingThreshold')}
        />
      </div>

      {showActiveToggle && (
        <Switch
          label={m.active}
          checked={watch('isActive') ?? true}
          onChange={(checked) => setValue('isActive', checked)}
        />
      )}
      <Button type="submit" isLoading={isSubmitting} className="self-end">
        {common.actions.save}
      </Button>
    </form>
  );
}

/** Which governorates can't take orders yet, or that all of them can. */
function CoverageNotice({
  zones,
  methods,
  rates,
}: {
  zones: ShippingZone[];
  methods: ShippingMethod[];
  rates: ShippingRate[];
}) {
  const m = useMessages(shippingMessages);
  const common = useMessages(commonMessages);
  const missing = uncoveredGovernorates(zones, methods, rates);

  if (missing.length === 0) {
    return (
      <Callout className="mb-4">
        {m.coverageAll(IRAQ_GOVERNORATE_NAMES.length)}
      </Callout>
    );
  }
  return (
    <Callout tone="warning" className="mb-4">
      {missing.length === IRAQ_GOVERNORATE_NAMES.length
        ? m.coverageNone
        : m.coverageMissing(
            missing
              .map((name) => labelFor(common.governorate, name))
              .join(common.listSeparator),
          )}
    </Callout>
  );
}

export default function ShippingZonesPage() {
  const { data: zones, isLoading, isError } = useShippingZonesQuery();
  const { data: methods } = useShippingMethodsQuery();
  const { data: rates } = useShippingRatesQuery();
  const createMutation = useCreateShippingZoneMutation();
  const updateMutation = useUpdateShippingZoneMutation();
  const { showToast } = useToast();
  const m = useMessages(shippingMessages);
  const common = useMessages(commonMessages);
  const format = useFormat();
  const describeError = useApiErrorMessage();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<ShippingZone | null>(null);
  const editing = useMemo(() => {
    if (!editingZone) return null;
    const { known, unknown } = splitZoneGovernorates(editingZone.governorates);
    const rate = zoneFeeRate(editingZone, methods ?? [], rates ?? []);
    return {
      unknown,
      defaultValues: {
        name: editingZone.name,
        governorates: known,
        fee: rate ? String(rate.fee) : '',
        freeShippingThreshold:
          rate?.freeShippingThreshold != null
            ? String(rate.freeShippingThreshold)
            : '',
        isActive: editingZone.isActive,
      },
    };
  }, [editingZone, methods, rates]);

  async function handleCreate(values: ZoneFormValues) {
    try {
      await createMutation.mutateAsync(toZoneValues(values));
      showToast({ tone: 'success', title: m.zoneCreated });
      setIsCreateOpen(false);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotCreateZone,
        description: describeError(error),
      });
    }
  }

  async function handleUpdate(values: ZoneFormValues) {
    if (!editingZone) return;
    try {
      await updateMutation.mutateAsync({
        id: editingZone.id,
        values: { ...toZoneValues(values), isActive: values.isActive },
      });
      showToast({ tone: 'success', title: m.zoneUpdated });
      setEditingZone(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotUpdateZone,
        description: describeError(error),
      });
    }
  }

  if (isError) {
    return <ErrorState />;
  }

  return (
    <div>
      <PageHeader
        title={m.zonesTitle}
        description={m.zonesDescription}
        action={
          <Button
            leadingIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsCreateOpen(true)}
          >
            {m.addZone}
          </Button>
        }
      />
      {zones && methods && rates && (
        <CoverageNotice zones={zones} methods={methods} rates={rates} />
      )}
      <DataTable
        columns={[
          {
            key: 'name',
            header: common.fields.name,
            render: (row: ShippingZone) => row.name,
          },
          {
            key: 'governorates',
            header: m.governorates,
            render: (row: ShippingZone) => {
              const { known, unknown } = splitZoneGovernorates(
                row.governorates,
              );
              if (
                unknown.length === 0 &&
                known.length === IRAQ_GOVERNORATE_NAMES.length
              ) {
                return m.allGovernorates(known.length);
              }
              return [
                ...known.map((name) => labelFor(common.governorate, name)),
                ...unknown,
              ].join(common.listSeparator);
            },
          },
          {
            key: 'fee',
            header: m.deliveryFeeColumn,
            render: (row: ShippingZone) => {
              const rate = checkoutRate(row, methods ?? [], rates ?? []);
              if (!rate) {
                return (
                  <span className="text-warning-500">
                    {methods && rates ? m.noFeeYet : '…'}
                  </span>
                );
              }
              return (
                <span>
                  {format.money(rate.fee, 'IQD')}
                  {rate.freeShippingThreshold != null && (
                    <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                      {m.freeFrom(
                        format.money(rate.freeShippingThreshold, 'IQD'),
                      )}
                    </span>
                  )}
                </span>
              );
            },
          },
          {
            key: 'isActive',
            header: common.fields.status,
            render: (row: ShippingZone) => (
              <Badge tone={row.isActive ? 'success' : 'neutral'}>
                {row.isActive ? m.active : m.inactive}
              </Badge>
            ),
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: ShippingZone) => (
              <button
                type="button"
                aria-label={m.editNamed(row.name)}
                onClick={() => setEditingZone(row)}
                className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            ),
          },
        ]}
        rows={zones ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyTitle={m.noZones}
        emptyDescription={m.noZonesDescription}
        emptyAction={
          <Button onClick={() => setIsCreateOpen(true)}>{m.addZone}</Button>
        }
      />

      <Dialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={m.addShippingZone}
      >
        <ZoneForm
          onSubmit={handleCreate}
          isSubmitting={createMutation.isPending}
        />
      </Dialog>

      <Dialog
        open={editingZone !== null}
        onClose={() => setEditingZone(null)}
        title={m.editShippingZone}
      >
        {editingZone && editing && (
          <ZoneForm
            // Re-filled once the methods and rates arrive, so the fee shows.
            key={`${editingZone.id}:${methods && rates ? 'priced' : 'loading'}`}
            defaultValues={editing.defaultValues}
            unknownGovernorates={editing.unknown}
            showActiveToggle
            onSubmit={handleUpdate}
            isSubmitting={updateMutation.isPending}
          />
        )}
      </Dialog>
    </div>
  );
}

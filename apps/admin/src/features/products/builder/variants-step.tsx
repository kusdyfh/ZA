'use client';

import { useState, type InputHTMLAttributes } from 'react';
import { Check, Copy, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  Button,
  Callout,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  useToast,
} from '@za/ui';
import { cn } from '@za/shared';
import { ApiError } from '@/lib/api/client';
import {
  useCreateColorMutation,
  useDeleteColorMutation,
  useUpdateColorMutation,
  type Color,
} from '@/features/colors/api';
import {
  useCreateSizeMutation,
  useDeleteSizeMutation,
  useUpdateSizeMutation,
  type Size,
} from '@/features/sizes/api';
import { commonMessages, useApiErrorMessage, useMessages } from '@/lib/i18n';
import { COLOR_NOTE_MAX_LENGTH } from '../color-notes-api';
import { productMessages } from '../messages';
import { axesOf, buildMatrix, type NamedOption } from './matrix';
import { comboKey, parseStock, type DraftVariant } from './model';
import type { RowErrors, StepCheck, VariantField } from './validation';

const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export interface VariantsDraft {
  rows: DraftVariant[];
  /** Rows taken out of the matrix (their color or size was unticked, or removed on purpose); revived if it comes back. */
  parked: DraftVariant[];
  /** Combinations removed on purpose; not re-created by the matrix. */
  excluded: Set<string>;
}

function CellInput({
  error,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { error?: string }) {
  return (
    <div className="min-w-0">
      <input
        {...props}
        aria-invalid={error ? true : undefined}
        className={cn(
          'h-9 w-full rounded-md border bg-white px-2 text-sm text-neutral-900 outline-none focus:ring-2 focus:ring-pink-500/40 dark:bg-neutral-900 dark:text-neutral-100',
          error
            ? 'border-danger-500'
            : 'border-neutral-300 dark:border-neutral-700',
          className,
        )}
      />
      {error && <p className="text-danger-500 mt-1 text-xs">{error}</p>}
    </div>
  );
}

/** Step 2: which colors and sizes the product comes in, a note per color, and each variant's SKU, price and stock. */
export function VariantsStep({
  draft,
  onChange,
  productSku,
  productPrice,
  colors,
  sizes,
  check,
  serverErrors,
  showErrors,
  stockEnabled,
  colorNotes,
  onColorNotesChange,
}: {
  draft: VariantsDraft;
  onChange: (draft: VariantsDraft) => void;
  productSku: string;
  productPrice: number | undefined;
  colors: Color[];
  sizes: Size[];
  check: StepCheck<VariantField>;
  serverErrors: RowErrors<VariantField>;
  showErrors: boolean;
  stockEnabled: boolean;
  /** Each color's note for shoppers, by color id; null hides the notes. */
  colorNotes: Record<string, string> | null;
  onColorNotesChange: (notes: Record<string, string>) => void;
}) {
  const colorOptions: NamedOption[] = colors.map((color) => ({
    id: color.id,
    name: color.name,
  }));
  const sizeOptions: NamedOption[] = [...sizes]
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((size) => ({ id: size.id, name: size.label }));
  const colorById = new Map(colors.map((color) => [color.id, color]));
  const sizeById = new Map(sizes.map((size) => [size.id, size]));
  const axes = axesOf(draft.rows, colorOptions, sizeOptions);
  const [bulkPrice, setBulkPrice] = useState('');
  const [bulkStock, setBulkStock] = useState('');
  const [editingColorId, setEditingColorId] = useState<string | null>(null);
  const [editingSizeId, setEditingSizeId] = useState<string | null>(null);
  const editingColor = editingColorId ? colorById.get(editingColorId) : null;
  const editingSize = editingSizeId ? sizeById.get(editingSizeId) : null;
  const { showToast } = useToast();
  const t = useMessages(productMessages).variants;

  /** Inventory → Stock (movements, returns, thresholds) still looks variants up by id. */
  async function copyId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      showToast({
        tone: 'success',
        title: t.idCopied,
        description: t.idCopiedDescription,
      });
    } catch {
      showToast({ tone: 'danger', title: t.couldNotCopy });
    }
  }

  function relayout(
    chosenColors: NamedOption[],
    chosenSizes: NamedOption[],
    excluded = draft.excluded,
  ) {
    const { rows, dropped } = buildMatrix({
      productSku,
      colors: chosenColors,
      sizes: chosenSizes,
      current: [...draft.rows, ...draft.parked],
      excluded,
    });
    onChange({ rows, parked: dropped, excluded });
  }

  function toggle<T extends NamedOption>(list: T[], all: T[], option: T): T[] {
    const chosen = new Set(list.map((item) => item.id));
    if (chosen.has(option.id)) chosen.delete(option.id);
    else chosen.add(option.id);
    return all.filter((item) => chosen.has(item.id));
  }

  function updateRow(key: string, patch: Partial<DraftVariant>) {
    onChange({
      ...draft,
      rows: draft.rows.map((row) =>
        row.key === key ? { ...row, ...patch } : row,
      ),
    });
  }

  function removeRow(row: DraftVariant) {
    const excluded = new Set(draft.excluded).add(
      comboKey(row.colorId, row.sizeId),
    );
    onChange({
      rows: draft.rows.filter((item) => item.key !== row.key),
      parked: [...draft.parked, row],
      excluded,
    });
  }

  function restoreAll() {
    relayout(
      axesOf([...draft.rows, ...draft.parked], colorOptions, sizeOptions)
        .colors,
      axesOf([...draft.rows, ...draft.parked], colorOptions, sizeOptions).sizes,
      new Set(),
    );
  }

  /**
   * A color or size was deleted for good (the API only allows that when no
   * saved variant uses it, so any rows left for it are unsaved): lay the
   * matrix out without it and forget its parked rows and color note.
   */
  function forgetOption(kind: 'color' | 'size', id: string) {
    const isGone = (row: DraftVariant) =>
      (kind === 'color' ? row.colorId : row.sizeId) === id;
    if ([...draft.rows, ...draft.parked].some(isGone)) {
      const { rows, dropped } = buildMatrix({
        productSku,
        colors:
          kind === 'color'
            ? axes.colors.filter((option) => option.id !== id)
            : axes.colors,
        sizes:
          kind === 'size'
            ? axes.sizes.filter((option) => option.id !== id)
            : axes.sizes,
        current: [...draft.rows, ...draft.parked],
        excluded: draft.excluded,
      });
      onChange({
        rows,
        parked: dropped.filter((row) => !isGone(row)),
        excluded: draft.excluded,
      });
    }
    if (kind === 'color' && colorNotes && id in colorNotes) {
      const rest = { ...colorNotes };
      delete rest[id];
      onColorNotesChange(rest);
    }
  }

  function applyToAll(field: 'priceOverride' | 'stock', value: string) {
    onChange({
      ...draft,
      rows: draft.rows.map((row) => ({ ...row, [field]: value })),
    });
  }

  const goingAway = draft.parked.filter((row) => row.id);
  const stockGoingAway = goingAway.reduce(
    (sum, row) => sum + (row.savedStock ?? 0),
    0,
  );
  const errorsFor = (key: string) => ({
    ...(showErrors ? check.rowErrors[key] : {}),
    ...serverErrors[key],
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.colors}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-sm text-neutral-500 dark:text-neutral-400">
              {t.colorsHelp}
            </p>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={t.colors}
            >
              {colors.map((color) => {
                const isOn = axes.colors.some((item) => item.id === color.id);
                return (
                  <div
                    key={color.id}
                    className={cn(
                      'flex items-center rounded-full border text-sm',
                      isOn
                        ? 'border-pink-500 bg-pink-50 text-pink-900 dark:bg-pink-950/40 dark:text-pink-100'
                        : 'border-neutral-300 text-neutral-700 hover:border-neutral-400 dark:border-neutral-700 dark:text-neutral-300',
                      editingColorId === color.id && 'ring-2 ring-pink-500/40',
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={isOn}
                      onClick={() =>
                        relayout(
                          toggle(axes.colors, colorOptions, color),
                          axes.sizes,
                        )
                      }
                      className="flex items-center gap-2 rounded-full py-1 pe-1.5 ps-1"
                    >
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-black/10"
                        style={{ backgroundColor: color.hexCode }}
                        aria-hidden="true"
                      >
                        {isOn && (
                          <Check className="h-3.5 w-3.5 text-white mix-blend-difference" />
                        )}
                      </span>
                      {color.name}
                    </button>
                    <button
                      type="button"
                      aria-label={t.editColorNamed(color.name)}
                      title={t.editColorNamed(color.name)}
                      aria-expanded={editingColorId === color.id}
                      onClick={() =>
                        setEditingColorId((current) =>
                          current === color.id ? null : color.id,
                        )
                      }
                      className="me-1 rounded-full p-1 opacity-60 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
              <NewColor
                onCreated={(color) =>
                  relayout(
                    [...axes.colors, { id: color.id, name: color.name }],
                    axes.sizes,
                  )
                }
              />
            </div>

            {editingColor && (
              <EditColor
                key={editingColor.id}
                color={editingColor}
                onClose={() => setEditingColorId(null)}
                onDeleted={(color) => {
                  setEditingColorId(null);
                  forgetOption('color', color.id);
                }}
              />
            )}

            {colorNotes && axes.colors.length > 0 && (
              <div className="mt-5 border-t border-neutral-200 pt-4 dark:border-neutral-800">
                <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                  {t.colorNotes}
                </p>
                <p className="mb-3 mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                  {t.colorNotesHelp}
                </p>
                <ul className="flex flex-col gap-2">
                  {axes.colors.map((option) => {
                    const note = colorNotes[option.id] ?? '';
                    const nearLimit = note.length >= COLOR_NOTE_MAX_LENGTH - 40;
                    return (
                      // The note drops under the name when the card is narrow.
                      <li
                        key={option.id}
                        className="flex flex-wrap items-start gap-x-2 gap-y-1"
                      >
                        <span className="flex w-28 shrink-0 items-center gap-2 pt-2">
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                            style={{
                              backgroundColor: colorById.get(option.id)
                                ?.hexCode,
                            }}
                            aria-hidden="true"
                          />
                          <span
                            className="truncate text-sm text-neutral-700 dark:text-neutral-300"
                            title={option.name}
                          >
                            {option.name}
                          </span>
                        </span>
                        <div className="min-w-[12rem] flex-1">
                          <CellInput
                            aria-label={t.colorNoteFor(option.name)}
                            // Empty, it follows the page (so the hint reads right); typed, the note's own language.
                            dir={note ? 'auto' : undefined}
                            maxLength={COLOR_NOTE_MAX_LENGTH}
                            placeholder={t.colorNotePlaceholder}
                            value={note}
                            onChange={(event) =>
                              onColorNotesChange({
                                ...colorNotes,
                                [option.id]: event.target.value,
                              })
                            }
                          />
                          {nearLimit && (
                            <p className="mt-1 text-end text-xs tabular-nums text-neutral-500">
                              {note.length}/{COLOR_NOTE_MAX_LENGTH}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.sizes}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-sm text-neutral-500 dark:text-neutral-400">
              {t.sizesHelp}
            </p>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={t.sizes}
            >
              {sizeOptions.map((size) => {
                const isOn = axes.sizes.some((item) => item.id === size.id);
                return (
                  <div
                    key={size.id}
                    className={cn(
                      'flex items-center rounded-full border text-sm font-medium',
                      isOn
                        ? 'border-pink-500 bg-pink-500 text-white'
                        : 'border-neutral-300 text-neutral-700 hover:border-neutral-400 dark:border-neutral-700 dark:text-neutral-300',
                      editingSizeId === size.id && 'ring-2 ring-pink-500/40',
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={isOn}
                      onClick={() =>
                        relayout(
                          axes.colors,
                          toggle(axes.sizes, sizeOptions, size),
                        )
                      }
                      className="min-w-[2.25rem] rounded-full py-1.5 pe-1 ps-3"
                    >
                      {size.name}
                    </button>
                    <button
                      type="button"
                      aria-label={t.editSizeNamed(size.name)}
                      title={t.editSizeNamed(size.name)}
                      aria-expanded={editingSizeId === size.id}
                      onClick={() =>
                        setEditingSizeId((current) =>
                          current === size.id ? null : size.id,
                        )
                      }
                      className="me-1 rounded-full p-1 opacity-60 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
              <NewSize
                onCreated={(size) =>
                  relayout(axes.colors, [
                    ...axes.sizes,
                    { id: size.id, name: size.label },
                  ])
                }
              />
            </div>

            {editingSize && (
              <EditSize
                key={editingSize.id}
                size={editingSize}
                onClose={() => setEditingSizeId(null)}
                onDeleted={(size) => {
                  setEditingSizeId(null);
                  forgetOption('size', size.id);
                }}
              />
            )}
          </CardContent>
        </Card>
      </div>

      {goingAway.length > 0 && (
        <Callout tone="warning">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {t.goingAway(
                goingAway.length,
                stockGoingAway,
                goingAway
                  .map(
                    (row) =>
                      [
                        row.colorId && colorById.get(row.colorId)?.name,
                        row.sizeId && sizeById.get(row.sizeId)?.label,
                      ]
                        .filter(Boolean)
                        .join(' / ') || row.sku,
                  )
                  .join(t.listSeparator),
              )}
            </span>
            <Button
              size="sm"
              variant="outline"
              leadingIcon={<RotateCcw className="h-4 w-4" />}
              onClick={restoreAll}
            >
              {t.keepThem}
            </Button>
          </div>
        </Callout>
      )}

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>{t.title}</CardTitle>
            <p
              className="mt-1 text-sm text-neutral-500 dark:text-neutral-400"
              aria-live="polite"
            >
              {axes.colors.length > 0 && axes.sizes.length > 0
                ? t.matrixSummary(
                    axes.colors.length,
                    axes.sizes.length,
                    draft.rows.length,
                  )
                : t.variantCount(draft.rows.length)}
            </p>
          </div>
          {draft.excluded.size > 0 && (
            <Button
              size="sm"
              variant="ghost"
              leadingIcon={<RotateCcw className="h-4 w-4" />}
              onClick={restoreAll}
            >
              {t.bringBack}
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {draft.rows.length > 1 && (
            <div className="mb-4 grid grid-cols-1 gap-3 rounded-lg bg-neutral-50 p-3 sm:grid-cols-2 dark:bg-neutral-900/60">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Input
                    label={t.priceForAll}
                    type="number"
                    step="0.01"
                    placeholder={t.emptyIsProductPrice}
                    value={bulkPrice}
                    onChange={(event) => setBulkPrice(event.target.value)}
                  />
                </div>
                <Button
                  variant="outline"
                  onClick={() => applyToAll('priceOverride', bulkPrice)}
                >
                  {t.apply}
                </Button>
              </div>
              {stockEnabled && (
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Input
                      label={t.stockForAll}
                      type="number"
                      min={0}
                      step={1}
                      value={bulkStock}
                      onChange={(event) => setBulkStock(event.target.value)}
                    />
                  </div>
                  <Button
                    variant="outline"
                    disabled={parseStock(bulkStock) === null}
                    onClick={() => applyToAll('stock', bulkStock)}
                  >
                    {t.apply}
                  </Button>
                </div>
              )}
            </div>
          )}

          {showErrors &&
            check.formErrors.map((message) => (
              <p
                key={message}
                className="text-danger-500 mb-3 text-sm"
                role="alert"
              >
                {message}
              </p>
            ))}

          {draft.rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-start text-xs font-medium uppercase text-neutral-500 dark:border-neutral-800">
                    <th className="py-2 pe-3">{t.variant}</th>
                    <th className="py-2 pe-3">{t.sku}</th>
                    <th className="py-2 pe-3">{t.barcode}</th>
                    <th className="py-2 pe-3">{t.priceOverride}</th>
                    {stockEnabled && <th className="py-2 pe-3">{t.stock}</th>}
                    <th className="w-20 py-2">
                      <span className="sr-only">{t.actions}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {draft.rows.map((row) => {
                    const color = row.colorId
                      ? colorById.get(row.colorId)
                      : undefined;
                    const size = row.sizeId
                      ? sizeById.get(row.sizeId)
                      : undefined;
                    const label =
                      [color?.name, size?.label].filter(Boolean).join(' / ') ||
                      t.oneOption;
                    const errors = errorsFor(row.key);
                    return (
                      <tr
                        key={row.key}
                        className="border-b border-neutral-100 align-top dark:border-neutral-800/70"
                      >
                        <td className="py-2 pe-3">
                          <div className="flex items-center gap-2 pt-1.5">
                            {color && (
                              <span
                                className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                                style={{ backgroundColor: color.hexCode }}
                                aria-hidden="true"
                              />
                            )}
                            <span className="font-medium text-neutral-900 dark:text-neutral-100">
                              {label}
                            </span>
                            {!row.id && (
                              <span className="rounded bg-pink-100 px-1.5 text-[10px] font-semibold uppercase text-pink-800 dark:bg-pink-900/50 dark:text-pink-200">
                                {t.newBadge}
                              </span>
                            )}
                          </div>
                          {errors.combination && (
                            <p className="text-danger-500 mt-1 text-xs">
                              {errors.combination}
                            </p>
                          )}
                        </td>
                        <td className="py-2 pe-3">
                          <CellInput
                            aria-label={t.skuFor(label)}
                            dir="ltr"
                            value={row.sku}
                            error={errors.sku}
                            onChange={(event) =>
                              updateRow(row.key, { sku: event.target.value })
                            }
                          />
                        </td>
                        <td className="py-2 pe-3">
                          <CellInput
                            aria-label={t.barcodeFor(label)}
                            dir="ltr"
                            placeholder={t.optional}
                            value={row.barcode}
                            error={errors.barcode}
                            onChange={(event) =>
                              updateRow(row.key, {
                                barcode: event.target.value,
                              })
                            }
                          />
                        </td>
                        <td className="py-2 pe-3">
                          <CellInput
                            aria-label={t.priceOverrideFor(label)}
                            type="number"
                            step="0.01"
                            inputMode="decimal"
                            placeholder={
                              productPrice
                                ? String(productPrice)
                                : t.productPrice
                            }
                            value={row.priceOverride}
                            error={errors.priceOverride}
                            onChange={(event) =>
                              updateRow(row.key, {
                                priceOverride: event.target.value,
                              })
                            }
                          />
                        </td>
                        {stockEnabled && (
                          <td className="py-2 pe-3">
                            <CellInput
                              aria-label={t.stockFor(label)}
                              type="number"
                              min={0}
                              step={1}
                              inputMode="numeric"
                              value={row.stock}
                              error={errors.stock}
                              onChange={(event) =>
                                updateRow(row.key, {
                                  stock: event.target.value,
                                })
                              }
                            />
                            {row.reserved > 0 && !errors.stock && (
                              <p className="mt-1 text-xs text-neutral-500">
                                {t.inCarts(row.reserved)}
                              </p>
                            )}
                          </td>
                        )}
                        <td className="flex py-2">
                          {row.id && (
                            <button
                              type="button"
                              aria-label={t.copyIdOf(label)}
                              title={t.copyIdTitle}
                              onClick={() => void copyId(row.id!)}
                              className="mt-0.5 rounded-md p-2 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            >
                              <Copy className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={t.removeNamed(label)}
                            title={t.removeTitle}
                            onClick={() => removeRow(row)}
                            className="hover:bg-danger-500/10 hover:text-danger-500 mt-0.5 rounded-md p-2 text-neutral-500"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {draft.rows.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-neutral-300 px-6 py-8 text-center dark:border-neutral-700">
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                {t.emptyHelp}
              </p>
              <Button
                variant="outline"
                onClick={() => relayout([], [], new Set())}
              >
                {t.sellAsOne}
              </Button>
            </div>
          )}

          {showErrors && check.warnings.length > 0 && (
            <ul className="text-warning-500 mt-4 list-disc ps-5 text-sm">
              {check.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function NewColor({ onCreated }: { onCreated: (color: Color) => void }) {
  const createMutation = useCreateColorMutation();
  const { showToast } = useToast();
  const t = useMessages(productMessages).variants;
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [hex, setHex] = useState('#E8567F');
  const [error, setError] = useState<string | null>(null);

  async function add() {
    if (!name.trim()) return setError(t.nameColor);
    if (!HEX_PATTERN.test(hex)) return setError(t.hexInvalid);
    try {
      const color = await createMutation.mutateAsync({
        name: name.trim(),
        hexCode: hex.toUpperCase(),
      });
      showToast({ tone: 'success', title: t.colorAdded(color.name) });
      onCreated(color);
      setIsOpen(false);
      setName('');
      setError(null);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? describeError(caught) : t.couldNotAddColor,
      );
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1 rounded-full border border-dashed border-neutral-400 px-3 py-1 text-sm text-neutral-600 hover:border-pink-500 hover:text-pink-600 dark:text-neutral-400"
      >
        <Plus className="h-4 w-4" aria-hidden="true" /> {t.newColor}
      </button>
    );
  }
  return (
    <div className="flex w-full flex-wrap items-end gap-2 rounded-md border border-neutral-200 p-3 dark:border-neutral-700">
      <input
        type="color"
        aria-label={t.shade}
        value={HEX_PATTERN.test(hex) ? hex : '#000000'}
        onChange={(event) => setHex(event.target.value.toUpperCase())}
        className="h-10 w-12 cursor-pointer rounded-sm border border-neutral-300 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-900"
      />
      <div className="w-28">
        <Input
          label={t.hex}
          dir="ltr"
          value={hex}
          onChange={(event) => setHex(event.target.value.trim())}
        />
      </div>
      <div className="min-w-[10rem] flex-1">
        <Input
          label={t.name}
          placeholder={t.colorNamePlaceholder}
          value={name}
          autoFocus
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              void add();
            }
          }}
        />
      </div>
      <Button variant="outline" onClick={() => setIsOpen(false)}>
        {common.actions.cancel}
      </Button>
      <Button isLoading={createMutation.isPending} onClick={() => void add()}>
        {common.actions.add}
      </Button>
      {error && <p className="text-danger-500 w-full text-xs">{error}</p>}
    </div>
  );
}

function NewSize({ onCreated }: { onCreated: (size: Size) => void }) {
  const createMutation = useCreateSizeMutation();
  const t = useMessages(productMessages).variants;
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const [isOpen, setIsOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function add() {
    if (!label.trim()) return setError(t.nameSize);
    try {
      const size = await createMutation.mutateAsync({ label: label.trim() });
      onCreated(size);
      setIsOpen(false);
      setLabel('');
      setError(null);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? describeError(caught) : t.couldNotAddSize,
      );
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1 rounded-full border border-dashed border-neutral-400 px-3 py-1.5 text-sm text-neutral-600 hover:border-pink-500 hover:text-pink-600 dark:text-neutral-400"
      >
        <Plus className="h-4 w-4" aria-hidden="true" /> {t.newSize}
      </button>
    );
  }
  return (
    <div className="flex w-full items-end gap-2 rounded-md border border-neutral-200 p-3 dark:border-neutral-700">
      <div className="flex-1">
        <Input
          label={t.sizeLabel}
          placeholder={t.sizePlaceholder}
          value={label}
          autoFocus
          onChange={(event) => setLabel(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              void add();
            }
          }}
        />
      </div>
      <Button variant="outline" onClick={() => setIsOpen(false)}>
        {common.actions.cancel}
      </Button>
      <Button isLoading={createMutation.isPending} onClick={() => void add()}>
        {common.actions.add}
      </Button>
      {error && <p className="text-danger-500 w-full text-xs">{error}</p>}
    </div>
  );
}

/**
 * Fixes a color added with the wrong name or shade, or deletes it for good.
 * Colors are shared by every product, so the change shows wherever the color
 * is used, and the API refuses to delete one a saved product still uses.
 */
function EditColor({
  color,
  onClose,
  onDeleted,
}: {
  color: Color;
  onClose: () => void;
  onDeleted: (color: Color) => void;
}) {
  const updateMutation = useUpdateColorMutation();
  const deleteMutation = useDeleteColorMutation();
  const { showToast } = useToast();
  const t = useMessages(productMessages).variants;
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const [name, setName] = useState(color.name);
  const [hex, setHex] = useState(color.hexCode.toUpperCase());
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function save() {
    if (!name.trim()) return setError(t.nameColor);
    if (!HEX_PATTERN.test(hex)) return setError(t.hexInvalid);
    try {
      const saved = await updateMutation.mutateAsync({
        id: color.id,
        values: { name: name.trim(), hexCode: hex.toUpperCase() },
      });
      showToast({ tone: 'success', title: t.colorUpdated(saved.name) });
      onClose();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? describeError(caught)
          : t.couldNotUpdateColor,
      );
    }
  }

  async function remove() {
    try {
      await deleteMutation.mutateAsync(color.id);
      showToast({ tone: 'success', title: t.colorDeleted(color.name) });
      onDeleted(color);
    } catch (caught) {
      setConfirmingDelete(false);
      setError(
        caught instanceof ApiError
          ? describeError(caught)
          : t.couldNotDeleteColor,
      );
    }
  }

  return (
    <div className="mt-3 rounded-md border border-neutral-200 p-3 dark:border-neutral-700">
      <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t.editColorTitle(color.name)}
      </p>
      <p className="mb-3 mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
        {t.editColorHelp}
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <input
          type="color"
          aria-label={t.shade}
          value={HEX_PATTERN.test(hex) ? hex : '#000000'}
          onChange={(event) => setHex(event.target.value.toUpperCase())}
          className="h-10 w-12 cursor-pointer rounded-sm border border-neutral-300 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-900"
        />
        <div className="w-28">
          <Input
            label={t.hex}
            dir="ltr"
            value={hex}
            onChange={(event) => setHex(event.target.value.trim())}
          />
        </div>
        <div className="min-w-[10rem] flex-1">
          <Input
            label={t.name}
            value={name}
            autoFocus
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void save();
              }
            }}
          />
        </div>
      </div>
      <EditorActions
        confirmingDelete={confirmingDelete}
        deleteLabel={t.deleteColor}
        confirmText={t.deleteColorConfirm(color.name)}
        isSaving={updateMutation.isPending}
        isDeleting={deleteMutation.isPending}
        onAskDelete={() => {
          setError(null);
          setConfirmingDelete(true);
        }}
        onKeep={() => setConfirmingDelete(false)}
        onDelete={() => void remove()}
        onCancel={onClose}
        onSave={() => void save()}
        saveLabel={common.actions.save}
        cancelLabel={common.actions.cancel}
        yesDeleteLabel={t.yesDelete}
        keepLabel={t.keepIt}
      />
      {error && (
        <p role="alert" className="text-danger-500 mt-2 text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

/** The size twin of EditColor: renames a size (its order stays) or deletes it. */
function EditSize({
  size,
  onClose,
  onDeleted,
}: {
  size: Size;
  onClose: () => void;
  onDeleted: (size: Size) => void;
}) {
  const updateMutation = useUpdateSizeMutation();
  const deleteMutation = useDeleteSizeMutation();
  const { showToast } = useToast();
  const t = useMessages(productMessages).variants;
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const [label, setLabel] = useState(size.label);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function save() {
    if (!label.trim()) return setError(t.nameSize);
    try {
      const saved = await updateMutation.mutateAsync({
        id: size.id,
        values: { label: label.trim() },
      });
      showToast({ tone: 'success', title: t.sizeUpdated(saved.label) });
      onClose();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? describeError(caught)
          : t.couldNotUpdateSize,
      );
    }
  }

  async function remove() {
    try {
      await deleteMutation.mutateAsync(size.id);
      showToast({ tone: 'success', title: t.sizeDeleted(size.label) });
      onDeleted(size);
    } catch (caught) {
      setConfirmingDelete(false);
      setError(
        caught instanceof ApiError
          ? describeError(caught)
          : t.couldNotDeleteSize,
      );
    }
  }

  return (
    <div className="mt-3 rounded-md border border-neutral-200 p-3 dark:border-neutral-700">
      <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t.editSizeTitle(size.label)}
      </p>
      <p className="mb-3 mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
        {t.editSizeHelp}
      </p>
      <Input
        label={t.sizeLabel}
        value={label}
        autoFocus
        onChange={(event) => setLabel(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            void save();
          }
        }}
      />
      <EditorActions
        confirmingDelete={confirmingDelete}
        deleteLabel={t.deleteSize}
        confirmText={t.deleteSizeConfirm(size.label)}
        isSaving={updateMutation.isPending}
        isDeleting={deleteMutation.isPending}
        onAskDelete={() => {
          setError(null);
          setConfirmingDelete(true);
        }}
        onKeep={() => setConfirmingDelete(false)}
        onDelete={() => void remove()}
        onCancel={onClose}
        onSave={() => void save()}
        saveLabel={common.actions.save}
        cancelLabel={common.actions.cancel}
        yesDeleteLabel={t.yesDelete}
        keepLabel={t.keepIt}
      />
      {error && (
        <p role="alert" className="text-danger-500 mt-2 text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

/** Delete on one side, Cancel/Save on the other; Delete asks once before it goes. */
function EditorActions({
  confirmingDelete,
  deleteLabel,
  confirmText,
  isSaving,
  isDeleting,
  onAskDelete,
  onKeep,
  onDelete,
  onCancel,
  onSave,
  saveLabel,
  cancelLabel,
  yesDeleteLabel,
  keepLabel,
}: {
  confirmingDelete: boolean;
  deleteLabel: string;
  confirmText: string;
  isSaving: boolean;
  isDeleting: boolean;
  onAskDelete: () => void;
  onKeep: () => void;
  onDelete: () => void;
  onCancel: () => void;
  onSave: () => void;
  saveLabel: string;
  cancelLabel: string;
  yesDeleteLabel: string;
  keepLabel: string;
}) {
  if (confirmingDelete) {
    return (
      <div
        role="alertdialog"
        aria-label={confirmText}
        className="bg-danger-500/10 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md p-2"
      >
        <span className="text-danger-500 text-sm">{confirmText}</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={onKeep} autoFocus>
            {keepLabel}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            isLoading={isDeleting}
            onClick={onDelete}
          >
            {yesDeleteLabel}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <Button
        size="sm"
        variant="ghost"
        className="text-danger-500"
        leadingIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
        onClick={onAskDelete}
      >
        {deleteLabel}
      </Button>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button size="sm" isLoading={isSaving} onClick={onSave}>
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}

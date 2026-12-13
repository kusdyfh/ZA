'use client';

import { CheckCircle2, CircleAlert, CircleDashed } from 'lucide-react';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@za/ui';
import { cn, formatCurrency } from '@za/shared';
import type { Color } from '@/features/colors/api';
import type { Size } from '@/features/sizes/api';
import {
  commonMessages,
  labelFor,
  useFormat,
  useLocale,
  useMessages,
} from '@/lib/i18n';
import type { ProductColorNote } from '../color-notes-api';
import { productMessages } from '../messages';
import type { ProductStatus } from '../types';
import type { DetailsValues } from './details-step';
import { FramedPhotoLayer, STORE_FRAME_COLOUR } from './framed-photo';
import {
  parseOverride,
  parseStock,
  type DraftMedia,
  type DraftVariant,
} from './model';
import type { StepKey } from './stepper';
import type { ReadinessItem } from './validation';

const ITEM_STEP: Record<string, StepKey> = {
  details: 'details',
  price: 'details',
  variants: 'variants',
  stock: 'variants',
  cover: 'media',
  media: 'media',
  gallery: 'media',
};

/** Step 4: how the product will look, and whether it is ready to go live. */
export function ReviewStep({
  details,
  currency,
  status,
  variants,
  media,
  colors,
  sizes,
  colorNotes,
  items,
  unsavedSteps,
  onGoTo,
}: {
  details: DetailsValues;
  currency: string;
  status: ProductStatus | null;
  variants: DraftVariant[];
  media: DraftMedia[];
  colors: Color[];
  sizes: Size[];
  /** Notes for the product's colors only, as they will be sent. */
  colorNotes: ProductColorNote[];
  items: ReadinessItem[];
  unsavedSteps: string[];
  onGoTo: (step: StepKey) => void;
}) {
  const t = useMessages(productMessages).review;
  const common = useMessages(commonMessages);
  const format = useFormat();
  const { locale } = useLocale();
  const cover = media.find((entry) => entry.isCover && entry.type === 'IMAGE');
  const colorIds = new Set(variants.map((row) => row.colorId));
  const sizeIds = new Set(variants.map((row) => row.sizeId));
  const shownColors = colors.filter((color) => colorIds.has(color.id));
  const notedColors = shownColors.flatMap((color) => {
    const note = colorNotes.find((item) => item.colorId === color.id)?.note;
    return note ? [{ color, note }] : [];
  });
  const shownSizes = [...sizes]
    .filter((size) => sizeIds.has(size.id))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const price = Number(details.price) || 0;
  const discount = details.discountPrice;
  const hasDiscount =
    discount !== undefined && discount > 0 && discount < price;
  const money = (value: number) =>
    locale === 'ar'
      ? format.money(value, currency)
      : formatCurrency(value, { currency });
  const overrides = variants
    .map((row) => parseOverride(row.priceOverride))
    .filter(
      (value): value is number => value !== undefined && !Number.isNaN(value),
    );
  const totalStock = variants.reduce(
    (sum, row) => sum + (parseStock(row.stock) ?? row.savedStock ?? 0),
    0,
  );
  const blockers = items.filter((item) => item.blocking && !item.ok);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <Card>
        <CardHeader>
          <CardTitle>{t.storefrontPreview}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
            <div
              className={cn(
                // The store's own card frame: 3:4, the photo whole, as framed.
                'relative aspect-[3/4] overflow-hidden',
                cover
                  ? STORE_FRAME_COLOUR
                  : 'bg-neutral-100 dark:bg-neutral-800',
              )}
            >
              {cover ? (
                <FramedPhotoLayer
                  url={cover.url}
                  alt={cover.altText}
                  framing={cover.framing}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-neutral-500">
                  {t.noCover}
                </div>
              )}
              {hasDiscount && (
                <span className="bg-danger-500 absolute start-3 top-3 rounded-full px-2 py-0.5 text-xs font-semibold text-white">
                  {t.sale}
                </span>
              )}
            </div>
            <div className="flex flex-col gap-2 p-4">
              <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                {details.name || t.untitled}
              </p>
              <p className="flex items-baseline gap-2">
                {hasDiscount ? (
                  <>
                    <span className="text-danger-500 font-semibold">
                      {money(discount)}
                    </span>
                    <span className="text-sm text-neutral-400 line-through">
                      {money(price)}
                    </span>
                  </>
                ) : (
                  <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                    {money(price)}
                  </span>
                )}
              </p>
              {overrides.length > 0 && (
                <p className="text-xs text-neutral-500">
                  {t.ownPrice(
                    overrides.length,
                    `${money(Math.min(...overrides))}${
                      overrides.length > 1 &&
                      Math.max(...overrides) !== Math.min(...overrides)
                        ? ` – ${money(Math.max(...overrides))}`
                        : ''
                    }`,
                  )}
                </p>
              )}
              {details.shortDescription && (
                <p
                  dir="auto"
                  className="text-sm text-neutral-600 dark:text-neutral-400"
                >
                  {details.shortDescription}
                </p>
              )}
              {shownColors.length > 0 && (
                <div className="flex flex-wrap gap-1.5" aria-label={t.colors}>
                  {shownColors.map((color) => (
                    <span
                      key={color.id}
                      title={color.name}
                      className="h-6 w-6 rounded-full border border-black/10"
                      style={{ backgroundColor: color.hexCode }}
                    />
                  ))}
                </div>
              )}
              {notedColors.length > 0 && (
                <ul
                  className="flex flex-col gap-1 text-xs text-neutral-600 dark:text-neutral-400"
                  aria-label={t.colorNotes}
                >
                  {notedColors.map(({ color, note }) => (
                    <li key={color.id} className="flex items-start gap-1.5">
                      <span
                        className="mt-0.5 h-3 w-3 shrink-0 rounded-full border border-black/10"
                        style={{ backgroundColor: color.hexCode }}
                        aria-hidden="true"
                      />
                      <span>
                        <span className="font-medium text-neutral-800 dark:text-neutral-200">
                          {color.name}:
                        </span>{' '}
                        <span dir="auto">{note}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {shownSizes.length > 0 && (
                <div className="flex flex-wrap gap-1.5" aria-label={t.sizes}>
                  {shownSizes.map((size) => (
                    <span
                      key={size.id}
                      className="rounded-full border border-neutral-300 px-2.5 py-0.5 text-xs dark:border-neutral-700"
                    >
                      {size.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-900">
              <dt className="text-xs text-neutral-500">{t.variants}</dt>
              <dd className="text-lg font-semibold">{variants.length}</dd>
            </div>
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-900">
              <dt className="text-xs text-neutral-500">{t.inStock}</dt>
              <dd className="text-lg font-semibold">{totalStock}</dd>
            </div>
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-900">
              <dt className="text-xs text-neutral-500">{t.photos}</dt>
              <dd className="text-lg font-semibold">
                {media.filter((entry) => entry.type === 'IMAGE').length}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>{t.readyToPublish}</CardTitle>
          {status && (
            <Badge tone={status === 'ACTIVE' ? 'success' : 'neutral'}>
              {labelFor(common.productStatus, status)}
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => onGoTo(ITEM_STEP[item.key] ?? 'details')}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-start hover:bg-neutral-50 dark:hover:bg-neutral-900"
                >
                  {item.ok ? (
                    <CheckCircle2
                      className="text-success-500 h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : item.blocking ? (
                    <CircleAlert
                      className="text-danger-500 h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <CircleDashed
                      className="text-warning-500 h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="flex-1 text-sm text-neutral-800 dark:text-neutral-200">
                    {item.label}
                  </span>
                  <span className="text-xs text-neutral-500">
                    {item.ok
                      ? t.done
                      : item.blocking
                        ? t.required
                        : t.recommended}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {unsavedSteps.length > 0 && (
            <p className="text-warning-500 mt-4 text-sm">
              {t.unsavedIn(unsavedSteps.join(t.listSeparator))}
            </p>
          )}
          <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400">
            {blockers.length > 0
              ? t.blockersMissing(blockers.length)
              : status === 'ACTIVE'
                ? t.isLive
                : t.allInPlace}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

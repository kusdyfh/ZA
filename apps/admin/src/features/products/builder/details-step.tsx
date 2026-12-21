'use client';

import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Input,
  Select,
  Textarea,
} from '@za/ui';
import {
  amountToFormValue,
  buildOptionalAmount,
} from '@/lib/forms/optional-amount';
import { useMessages } from '@/lib/i18n';
import { useAllCategoriesQuery } from '@/features/categories/api';
import { useBrandsQuery } from '@/features/brands/api';
import { productMessages, type ProductMessages } from '../messages';
import {
  PRODUCT_PLACEMENTS,
  SELECTABLE_PRODUCT_PLACEMENTS,
  type Product,
} from '../types';

/** The details form's rules, with its messages in the dashboard's language. */
export function buildDetailsSchema(
  t: ProductMessages['details'] = productMessages.en.details,
) {
  return z
    .object({
      name: z.string().trim().min(1, t.nameRequired),
      slug: z.string().optional(),
      sku: z.string().trim().min(1, t.skuRequired),
      shortDescription: z.string().optional(),
      description: z.string().optional(),
      // An emptied field is "no price yet", not 0.
      price: z.preprocess(
        (value) => (value === '' || value === null ? undefined : value),
        z.coerce
          .number({ invalid_type_error: t.enterPrice })
          .min(0, t.priceMin),
      ),
      discountPrice: buildOptionalAmount({
        enterNumber: t.enterNumber,
        positive: t.discountPositive,
      }),
      categoryId: z.string().min(1, t.chooseCategory),
      brandId: z.string().optional(),
      isFeatured: z.boolean().optional(),
      isBestSeller: z.boolean().optional(),
      isNewArrival: z.boolean().optional(),
      isGiftBox: z.boolean().optional(),
      placements: z.array(z.enum(PRODUCT_PLACEMENTS)).optional(),
    })
    .refine(
      (values) =>
        values.discountPrice === undefined ||
        values.discountPrice < values.price,
      {
        message: t.discountLower,
        path: ['discountPrice'],
      },
    );
}

export const detailsSchema = buildDetailsSchema();

export type DetailsValues = z.infer<typeof detailsSchema>;

export function detailsDefaults(product?: Product): DetailsValues {
  if (!product) {
    // An array default tells react-hook-form the placement checkboxes are a group.
    return {
      name: '',
      sku: '',
      price: undefined as unknown as number,
      categoryId: '',
      placements: [],
    };
  }
  return {
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    shortDescription: product.shortDescription ?? undefined,
    description: product.description ?? undefined,
    price: Number(product.price),
    discountPrice: amountToFormValue(product.discountPrice),
    categoryId: product.categoryId,
    brandId: product.brandId ?? undefined,
    isFeatured: product.isFeatured,
    isBestSeller: product.isBestSeller,
    isNewArrival: product.isNewArrival,
    isGiftBox: product.isGiftBox,
    placements: product.placements,
  };
}

/** Step 1: what the product is and what it costs. */
export function DetailsStep({
  form,
  isNew,
}: {
  form: UseFormReturn<DetailsValues>;
  isNew: boolean;
}) {
  const { data: categories } = useAllCategoriesQuery();
  const { data: brands } = useBrandsQuery({ limit: 100 });
  const t = useMessages(productMessages).details;
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t.productInformation}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label={t.name}
                errorText={errors.name?.message}
                {...register('name')}
              />
              <Input
                label={t.sku}
                dir="ltr"
                helperText={t.skuHelper}
                errorText={errors.sku?.message}
                {...register('sku')}
              />
            </div>
            {!isNew && (
              <Input
                label={t.slug}
                dir="ltr"
                helperText={t.slugHelper}
                {...register('slug')}
              />
            )}
            <Textarea
              label={t.shortDescription}
              helperText={t.shortDescriptionHelper}
              {...register('shortDescription')}
            />
            <Textarea
              label={t.description}
              rows={6}
              {...register('description')}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.priceAndCategory}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label={t.price}
                type="number"
                step="0.01"
                inputMode="decimal"
                errorText={errors.price?.message}
                {...register('price')}
              />
              <Input
                label={t.discountPrice}
                type="number"
                step="0.01"
                inputMode="decimal"
                helperText={t.discountHelper}
                errorText={errors.discountPrice?.message}
                {...register('discountPrice')}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label={t.category}
                placeholder={t.selectCategory}
                options={(categories?.data ?? []).map((category) => ({
                  value: category.id,
                  label: category.name,
                }))}
                errorText={errors.categoryId?.message}
                {...register('categoryId')}
              />
              <Select
                label={t.brand}
                placeholder={t.noBrand}
                options={(brands?.data ?? []).map((brand) => ({
                  value: brand.id,
                  label: brand.name,
                }))}
                {...register('brandId')}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.merchandising}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-5 flex flex-wrap gap-4">
            <Checkbox label={t.featured} {...register('isFeatured')} />
            <Checkbox label={t.bestSeller} {...register('isBestSeller')} />
            <Checkbox label={t.newArrival} {...register('isNewArrival')} />
            <Checkbox label={t.giftBox} {...register('isGiftBox')} />
          </div>
          <fieldset>
            <legend className="mb-1 text-sm font-medium text-neutral-800 dark:text-neutral-200">
              {t.homepagePlacement}
            </legend>
            <p className="mb-3 text-sm text-neutral-500 dark:text-neutral-400">
              {t.placementHelp}
            </p>
            <div className="flex flex-col gap-3">
              {SELECTABLE_PRODUCT_PLACEMENTS.map((placement) => (
                <Checkbox
                  key={placement}
                  label={t.placements[placement]}
                  value={placement}
                  {...register('placements')}
                />
              ))}
            </div>
          </fieldset>
        </CardContent>
      </Card>
    </div>
  );
}

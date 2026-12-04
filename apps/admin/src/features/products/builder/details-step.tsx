'use client';

import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle, Checkbox, Input, Select, Textarea } from '@za/ui';
import { amountToFormValue, optionalAmount } from '@/lib/forms/optional-amount';
import { useAllCategoriesQuery } from '@/features/categories/api';
import { useBrandsQuery } from '@/features/brands/api';
import { PRODUCT_PLACEMENT_LABELS, PRODUCT_PLACEMENTS, type Product } from '../types';

export const detailsSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required'),
    slug: z.string().optional(),
    sku: z.string().trim().min(1, 'SKU is required'),
    shortDescription: z.string().optional(),
    description: z.string().optional(),
    // An emptied field is "no price yet", not 0.
    price: z.preprocess(
      (value) => (value === '' || value === null ? undefined : value),
      z.coerce.number({ invalid_type_error: 'Enter a price' }).min(0, 'Price must be 0 or more'),
    ),
    discountPrice: optionalAmount,
    categoryId: z.string().min(1, 'Choose a category'),
    brandId: z.string().optional(),
    isFeatured: z.boolean().optional(),
    isBestSeller: z.boolean().optional(),
    isNewArrival: z.boolean().optional(),
    isGiftBox: z.boolean().optional(),
    placements: z.array(z.enum(PRODUCT_PLACEMENTS)).optional(),
  })
  .refine((values) => values.discountPrice === undefined || values.discountPrice < values.price, {
    message: 'The discount price must be lower than the price',
    path: ['discountPrice'],
  });

export type DetailsValues = z.infer<typeof detailsSchema>;

export function detailsDefaults(product?: Product): DetailsValues {
  if (!product) {
    // An array default tells react-hook-form the placement checkboxes are a group.
    return { name: '', sku: '', price: undefined as unknown as number, categoryId: '', placements: [] };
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
export function DetailsStep({ form, isNew }: { form: UseFormReturn<DetailsValues>; isNew: boolean }) {
  const { data: categories } = useAllCategoriesQuery();
  const { data: brands } = useBrandsQuery({ limit: 100 });
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Product information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Name" errorText={errors.name?.message} {...register('name')} />
              <Input
                label="SKU"
                helperText="The product's own code; variant SKUs are suggested from it"
                errorText={errors.sku?.message}
                {...register('sku')}
              />
            </div>
            {!isNew && (
              <Input
                label="Slug"
                helperText="The address on the storefront: /products/…"
                {...register('slug')}
              />
            )}
            <Textarea
              label="Short description"
              helperText="One or two sentences for product cards and search results"
              {...register('shortDescription')}
            />
            <Textarea label="Description" rows={6} {...register('description')} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Price and category</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Price"
                type="number"
                step="0.01"
                inputMode="decimal"
                errorText={errors.price?.message}
                {...register('price')}
              />
              <Input
                label="Discount price"
                type="number"
                step="0.01"
                inputMode="decimal"
                helperText="Leave empty for no discount"
                errorText={errors.discountPrice?.message}
                {...register('discountPrice')}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Category"
                placeholder="Select a category"
                options={(categories?.data ?? []).map((category) => ({ value: category.id, label: category.name }))}
                errorText={errors.categoryId?.message}
                {...register('categoryId')}
              />
              <Select
                label="Brand"
                placeholder="No brand"
                options={(brands?.data ?? []).map((brand) => ({ value: brand.id, label: brand.name }))}
                {...register('brandId')}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Merchandising</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-5 flex flex-wrap gap-4">
            <Checkbox label="Featured" {...register('isFeatured')} />
            <Checkbox label="Best seller" {...register('isBestSeller')} />
            <Checkbox label="New arrival" {...register('isNewArrival')} />
            <Checkbox label="Gift box" {...register('isGiftBox')} />
          </div>
          <fieldset>
            <legend className="mb-1 text-sm font-medium text-neutral-800 dark:text-neutral-200">
              Homepage placement
            </legend>
            <p className="mb-3 text-sm text-neutral-500 dark:text-neutral-400">
              Where on the homepage should this product appear? Pick any number of sections, or none.
            </p>
            <div className="flex flex-col gap-3">
              {PRODUCT_PLACEMENTS.map((placement) => (
                <Checkbox
                  key={placement}
                  label={PRODUCT_PLACEMENT_LABELS[placement]}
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

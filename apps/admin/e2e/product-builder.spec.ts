import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

/**
 * The product builder end to end: details → variants & stock → photos →
 * review & publish, against the real API. Covers the guards (nothing moves
 * on while a step is invalid, duplicate SKUs are caught, a removed saved
 * variant is announced before saving) and that typed work survives moving
 * between steps.
 */
function stepButton(page: Page, label: string) {
  return page.getByRole('navigation', { name: 'Product setup steps' }).getByRole('button', { name: new RegExp(label) });
}

test.describe('Product builder', () => {
  test('creates, validates, stocks, photographs and publishes a product', async ({ page }) => {
    const stamp = Date.now();
    const name = `E2E Builder ${stamp}`;
    const sku = `E2EB${stamp}`;

    await page.goto('/products/new');
    await expect(stepButton(page, 'Variants & stock')).toBeDisabled();

    // Nothing moves on while the details are incomplete or inconsistent.
    await page.getByRole('button', { name: /Create product & continue/ }).click();
    await expect(page.getByText('Name is required')).toBeVisible();
    await expect(page.getByText('Choose a category')).toBeVisible();

    await page.getByLabel('Name').fill(name);
    await page.getByLabel('SKU').fill(sku);
    await page.getByLabel('Price', { exact: true }).fill('50000');
    await page.getByLabel('Discount price').fill('60000');
    await page.getByLabel('Category').selectOption({ index: 1 });
    await page.getByRole('button', { name: /Create product & continue/ }).click();
    await expect(page.getByText('The discount price must be lower than the price')).toBeVisible();
    await page.getByLabel('Discount price').fill('');
    await page.getByRole('button', { name: /Create product & continue/ }).click();

    // Created: the builder moves on to the variants of the new product.
    await page.waitForURL(/\/products\/[^/]+\?step=variants/);
    await expect(page.getByRole('heading', { name })).toBeVisible();

    const colorButtons = page.getByRole('group', { name: 'Colors' }).getByRole('button', { pressed: false });
    const sizeButtons = page.getByRole('group', { name: 'Sizes' }).getByRole('button', { pressed: false });
    await colorButtons.nth(0).click();
    await colorButtons.nth(0).click(); // the next unpressed one
    await sizeButtons.nth(0).click();
    await sizeButtons.nth(0).click();
    await expect(page.getByText('2 colors × 2 sizes = 4 variants')).toBeVisible();

    // A repeated SKU is caught before anything is sent.
    const skuCells = page.getByRole('textbox', { name: /^SKU for / });
    const firstSku = await skuCells.nth(0).inputValue();
    await skuCells.nth(1).fill(firstSku.toLowerCase());
    await page.getByRole('button', { name: /Save & continue/ }).click();
    await expect(page.getByText('Same SKU as row 1')).toBeVisible();
    await skuCells.nth(1).fill(`${firstSku}-X`);

    await page.getByLabel('Stock for all').fill('5');
    await page.getByRole('button', { name: 'Apply' }).nth(1).click();
    await page.getByRole('button', { name: /Save & continue/ }).click();
    await expect(page.getByText('Variants saved', { exact: true })).toBeVisible();

    // Photos: an upload becomes the cover; it is tied to one of the product's colors.
    await expect(stepButton(page, 'Photos')).toHaveAttribute('aria-current', 'step');
    await page.getByTestId('media-file-input').setInputFiles(path.join(__dirname, 'fixtures', 'pink-scrub-front.png'));
    await expect(page.getByText('Cover', { exact: true }).first()).toBeVisible();
    await expect(page.getByLabel('Alt text')).toHaveValue('pink scrub front');
    await page.getByLabel('Shows color').selectOption({ index: 1 });

    // Typed work survives a trip to another step and back.
    await stepButton(page, 'Variants & stock').click();
    await expect(page.getByRole('spinbutton', { name: /^Stock for (?!all$)/ }).first()).toHaveValue('5');
    await stepButton(page, 'Photos').click();
    await expect(page.getByLabel('Alt text')).toHaveValue('pink scrub front');
    await expect(stepButton(page, 'Photos')).toContainText('unsaved');

    await page.getByRole('button', { name: /Save & continue/ }).click();
    await expect(page.getByText('Photos saved', { exact: true })).toBeVisible();

    // Review: preview and checklist, then publish.
    await expect(page.getByText('Storefront preview')).toBeVisible();
    await expect(page.getByText(name).last()).toBeVisible();
    await page.getByRole('button', { name: 'Publish', exact: true }).click();
    await expect(page.getByText('Product published', { exact: true })).toBeVisible();
    await expect(page.getByText('ACTIVE').first()).toBeVisible();

    // Unticking a color of a saved product announces what will be removed, and can be undone.
    await stepButton(page, 'Variants & stock').click();
    await page.getByRole('group', { name: 'Colors' }).getByRole('button', { pressed: true }).nth(1).click();
    await expect(page.getByText(/2 saved variants will be removed when you save, with 10 units of stock/)).toBeVisible();
    await page.getByRole('button', { name: 'Keep them' }).click();
    await expect(page.getByText('2 colors × 2 sizes = 4 variants')).toBeVisible();
    await expect(stepButton(page, 'Variants & stock')).not.toContainText('unsaved');
  });
});

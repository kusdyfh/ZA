import { expect, test } from '@playwright/test';

/**
 * Regression: emptying the "Discount price" field used to save a discount of 0
 * (a number input's empty value coerced to 0), which the storefront then showed
 * as "IQD 0" with the real price struck through. An empty field now means "no
 * discount", and 0 is refused before it is sent.
 */
test.describe('Product discount price', () => {
  test('clearing the discount removes it instead of saving 0, and 0 is refused', async ({ page }) => {
    const productName = `E2E Discount ${Date.now()}`;

    await page.goto('/products/new');
    await page.getByLabel('Name').fill(productName);
    await page.getByLabel('SKU').fill(`E2E-DISC-${Date.now()}`);
    await page.getByLabel('Price', { exact: true }).fill('100');
    await page.getByLabel('Discount price').fill('80');
    await page.getByLabel('Category').selectOption({ label: 'Bottoms' });
    await page.getByRole('button', { name: /Create product & continue/ }).click();
    await page.waitForURL(/\/products\/[^/]+\?step=variants/);
    await expect(page.getByRole('heading', { name: productName })).toBeVisible();

    // Back to the details step of the product builder.
    await page
      .getByRole('navigation', { name: 'Product setup steps' })
      .getByRole('button', { name: /Details/ })
      .click();
    await expect(page.getByLabel('Discount price')).toHaveValue('80');

    // 0 is not a discount: the form refuses it and sends nothing.
    let patchRequests = 0;
    page.on('request', (request) => {
      if (request.method() === 'PATCH' && /\/catalog\/products\/[^/]+$/.test(request.url())) {
        patchRequests += 1;
      }
    });
    await page.getByLabel('Discount price').fill('0');
    await page.getByRole('button', { name: /Save & continue/ }).click();
    await expect(page.getByText(/must be greater than zero/i)).toBeVisible();
    expect(patchRequests).toBe(0);

    // An emptied field removes the discount: no 0 goes out, and none is stored.
    await page.getByLabel('Discount price').fill('');
    const saved = page.waitForResponse(
      (response) =>
        response.request().method() === 'PATCH' && /\/catalog\/products\/[^/]+$/.test(response.url()),
    );
    await page.getByRole('button', { name: /Save & continue/ }).click();
    const response = await saved;

    expect(response.request().postDataJSON()).not.toHaveProperty('discountPrice');
    expect(response.status()).toBe(200);
    const body = (await response.json()) as { data: { discountPrice: string | null; price: string } };
    expect(body.data.discountPrice).toBeNull();
    expect(Number(body.data.price)).toBe(100);
  });
});

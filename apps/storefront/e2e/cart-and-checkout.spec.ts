import { expect, test, type Page } from '@playwright/test';
import { addSeededProductToCart } from './helpers';

test.use({ storageState: { cookies: [], origins: [] } });

const API_BASE_URL = process.env.E2E_API_URL ?? 'http://localhost:4100/v1';

function uniqueEmail(label: string): string {
  return `e2e-${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@za-store.test`;
}

/** Fills the delivery address with a new Basra address (delivery is nationwide). */
async function fillBasraAddress(page: Page, line1: string) {
  await page.getByLabel('Address line 1').fill(line1);
  await page.getByLabel('Governorate').selectOption('Basra');
  await page.getByLabel('City').selectOption({ index: 1 });
}

test.describe('Cart', () => {
  test('adds a variant to the cart and sees it reflected on the cart page', async ({ page }) => {
    await addSeededProductToCart(page);

    await page.goto('/cart');
    await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible();
    await expect(page.getByText('Classic V-Neck Scrub Top')).toBeVisible();
  });

  test('updates line item quantity and removes it, leaving the cart empty', async ({ page }) => {
    await addSeededProductToCart(page);
    await page.goto('/cart');

    await page.getByRole('button', { name: 'Increase quantity' }).click();
    await expect(page.getByRole('group', { name: 'Quantity' }).getByText('2', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Remove Classic V-Neck Scrub Top' }).click();
    await expect(page.getByText('Your cart is empty')).toBeVisible();
  });
});

/**
 * Ordering needs an account (no guest orders): a guest's cart survives
 * signing up or signing in, the account phone and saved address fill the
 * checkout, and delivery reaches every governorate.
 */
test.describe('Checkout with an account', () => {
  test('a guest cannot open checkout and is sent to sign in, then back to the cart', async ({ page }) => {
    await page.goto('/checkout');
    await page.waitForURL(/\/login\?redirect=%2Fcart&reason=checkout/);
    await expect(page.getByText(/Sign in to place your order — your cart is saved/)).toBeVisible();
  });

  test('a guest registers at checkout, keeps the cart, orders to Basra, and the account remembers the address', async ({ page }) => {
    // Guest: fill a cart with two of one item.
    await addSeededProductToCart(page);
    await page.goto('/cart');
    await page.getByRole('button', { name: 'Increase quantity' }).click();
    await expect(page.getByRole('group', { name: 'Quantity' }).getByText('2', { exact: true })).toBeVisible();

    // Checkout asks for an account; this customer is new, so they register instead.
    await page.getByRole('button', { name: 'Proceed to checkout' }).click();
    await page.waitForURL(/\/login\?redirect=%2Fcart&reason=checkout/);
    await page.getByRole('link', { name: 'Create an account' }).click();
    await page.waitForURL(/\/register\?redirect=%2Fcart&reason=checkout/);
    await expect(page.getByText(/your cart is saved and comes with you/)).toBeVisible();

    await page.getByLabel('First name').fill('Noor');
    await page.getByLabel('Last name').fill('Basri');
    await page.getByLabel('Email', { exact: true }).fill(uniqueEmail('journey'));
    await page.getByLabel('Mobile number').fill('0770 111 2233');
    await page.getByLabel('Password').fill('E2EJourneyPassword1234');
    await page.getByRole('button', { name: 'Create account' }).click();

    // Back on the cart, with the same items and quantity.
    await page.waitForURL('/cart');
    await expect(page.getByText('Classic V-Neck Scrub Top')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Quantity' }).getByText('2', { exact: true })).toBeVisible();

    // Checkout: the account phone is filled in; no phone code to enter (there is no verification).
    await page.getByRole('button', { name: 'Proceed to checkout' }).click();
    await page.waitForURL('/checkout');
    await expect(page.getByLabel('Phone').first()).toHaveValue('+9647701112233');
    await expect(page.getByRole('button', { name: /send code/i })).toHaveCount(0);

    await fillBasraAddress(page, 'Al-Ashar Street 12');
    await expect(page.getByText(/5,000/).first()).toBeVisible();
    await page.getByRole('button', { name: 'Place order' }).click();
    await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeVisible();

    // The delivery address is now saved to the account.
    await page.goto('/account/addresses');
    await expect(page.getByText('Al-Ashar Street 12')).toBeVisible();

    // Next order: the saved address is filled in; a different phone is used for this order only.
    await addSeededProductToCart(page);
    await page.goto('/checkout');
    await expect(page.getByLabel('Address line 1')).toHaveValue('Al-Ashar Street 12');
    await expect(page.getByLabel('Governorate')).toHaveValue('Basra');
    await page.getByLabel('Phone').first().fill('07809998877');
    await expect(page.getByLabel('Also make this my account phone number')).not.toBeChecked();
    await page.getByRole('button', { name: 'Place order' }).click();
    await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeVisible();

    // The account phone is unchanged.
    await page.goto('/account');
    await expect(page.getByLabel('Mobile number')).toHaveValue('+9647701112233');
  });

  test('an existing customer signs in instead of registering, and their guest cart comes along', async ({ page, request }) => {
    const email = uniqueEmail('returning');
    const password = 'E2EReturningPassword1234';
    const registered = await request.post(`${API_BASE_URL}/customers/auth/register`, {
      data: { email, password, firstName: 'Sara', lastName: 'Najafi', phone: '07711112222' },
    });
    expect(registered.ok()).toBe(true);

    // As a guest (this page is not signed in), fill a cart, then sign in at checkout.
    await addSeededProductToCart(page);
    await page.goto('/cart');
    await page.getByRole('button', { name: 'Proceed to checkout' }).click();
    await page.waitForURL(/\/login\?redirect=%2Fcart&reason=checkout/);
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await page.waitForURL('/cart');
    await expect(page.getByText('Classic V-Neck Scrub Top')).toBeVisible();
    await page.getByRole('button', { name: 'Proceed to checkout' }).click();
    await page.waitForURL('/checkout');
    await expect(page.getByLabel('Phone').first()).toHaveValue('+9647711112222');
  });
});

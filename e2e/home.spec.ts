import { expect, test } from '@playwright/test';

test('home page offers a clear rental search preview without fake listings', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/CheapRent/);
  await expect(page.getByRole('heading', { name: /A home that fits your budget/i })).toBeVisible();
  await expect(page.getByLabel('City or neighborhood')).toBeVisible();
  await expect(page.getByLabel('ZIP code')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Find rentals' })).toBeEnabled();
  await expect(page.getByText(/not a listing feed/i)).toBeVisible();
});

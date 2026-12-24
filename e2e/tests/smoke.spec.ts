import { expect, test } from '@playwright/test';

const PAGES = ['Overview', 'Warehouse Tasks', 'Stock & Bins', 'Deliveries', 'Sync'];

/** The panels ask again every 10 seconds, so one early "Degraded" is not a failure. */
const NEXT_POLL_MS = 15_000;
const FIRST_SYNC_MS = 25_000;

test('every page in the sidebar opens', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');
  const sidebar = page.getByRole('navigation', { name: 'Main' });

  await expect(sidebar.getByRole('link')).toHaveText(PAGES);
  // From the last to the first, so that every click changes the page.
  for (const name of PAGES.toReversed()) {
    await sidebar.getByRole('link', { name }).click();

    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(page).toHaveTitle(`${name} · ewm-pulse`);
  }
  expect(errors).toEqual([]);
});

test('the System status panel reports that PostgreSQL and Redis are up', async ({ page }) => {
  await page.goto('/sync');

  await expect(page.getByRole('heading', { name: 'System status' })).toBeVisible();
  await expect(page.getByText('Healthy', { exact: true })).toBeVisible({ timeout: NEXT_POLL_MS });
  await expect(page.getByRole('listitem').filter({ hasText: 'PostgreSQL' })).toContainText('Up');
  await expect(page.getByRole('listitem').filter({ hasText: 'Redis' })).toContainText('Up');
});

test('the data from SAP arrives, and "Sync now" brings more', async ({ page }) => {
  // The first sync alone may take as long as a whole test usually has.
  test.setTimeout(60_000);
  await page.goto('/sync');
  const status = page.getByRole('table', { name: 'Sync status' });
  const runs = page.getByRole('table', { name: 'Sync runs' });

  // The API starts to sync by itself.
  await expect(status.getByText('Up to date', { exact: true })).toHaveCount(7, {
    timeout: FIRST_SYNC_MS,
  });
  await expect(page.getByRole('banner').getByRole('link', { name: /^Synced / })).toBeVisible();

  const newestRun = runs.getByRole('row').nth(1);
  const before = (await newestRun.textContent()) ?? '';
  await page.getByRole('button', { name: 'Sync now' }).click();

  await expect(page.getByText('Started', { exact: true })).toBeVisible();
  await expect(newestRun).not.toHaveText(before);
});

test('the SAP connection panel reports that the mock answers', async ({ page }) => {
  await page.goto('/sync');

  await expect(page.getByRole('heading', { name: 'SAP connection' })).toBeVisible();
  await expect(page.getByText('Reachable', { exact: true })).toBeVisible();
  await expect(page.getByText('Local mock')).toBeVisible();
  await expect(page.getByText('localhost:3191')).toBeVisible();
});

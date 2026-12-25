import { isDeepStrictEqual } from 'node:util';

import { expect, type Locator, type Page, test } from '@playwright/test';

const FIRST_SYNC_MS = 40_000;

const CARDS = {
  '/': [
    'Open tasks',
    'Tasks confirmed today',
    'Confirmed in 24 hours',
    'Canceled tasks',
    'Open warehouse orders',
    'Bins in use',
    'Open inbound deliveries',
    'Open outbound deliveries',
    'Throughput',
    'Open tasks by age',
    'Open deliveries by due date',
  ],
  '/warehouse-tasks': [
    'Throughput',
    'Open tasks by age',
    'Cycle time by type',
    'Median cycle time',
    '90th percentile of the cycle time',
  ],
  '/stock': [
    'Bins in use',
    'Total stock',
    'Total stock over time',
    'Bin utilization by storage type',
    'Top products',
  ],
  '/deliveries': [
    'Open inbound deliveries',
    'Overdue inbound deliveries',
    'Open outbound deliveries',
    'Overdue outbound deliveries',
    'Open deliveries by status',
    'Open deliveries by due date',
    'Overdue deliveries by age',
  ],
};

const cardNamed = (page: Page, name: string) => page.getByRole('group', { name, exact: true });

/** The number of bins is the same all day, so it tells apart the warehouses without a race with the next sync. */
async function countBins(page: Page): Promise<number> {
  const note = cardNamed(page, 'Bins in use').getByText(/ bins have stock in them$/);
  const text = (await note.textContent()) ?? '';
  return Number(/ of ([\d,]+) bins/.exec(text)?.[1]?.replaceAll(',', ''));
}

async function chooseRange(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: /^Date range/ }).click();
  await page.getByRole('dialog', { name: 'Date range' }).getByRole('button', { name }).click();
}

/** Does something, and waits until a card has asked for its data with exactly these filters. */
async function expectRequest(
  page: Page,
  { path, query }: { path: string; query: Record<string, string> },
  act: () => Promise<unknown>,
): Promise<void> {
  const [response] = await Promise.all([
    page.waitForResponse((answer) => {
      const { pathname, searchParams } = new URL(answer.url());
      return (
        pathname === `/api/v1/kpis/${path}` &&
        isDeepStrictEqual(Object.fromEntries(searchParams), query)
      );
    }),
    act(),
  ]);
  expect(response.ok()).toBe(true);
}

/** After the first sync, which the API starts by itself. */
test.beforeAll(async ({ request }) => {
  test.setTimeout(FIRST_SYNC_MS + 5_000);
  await expect
    .poll(
      async () => {
        const answer = await request.get('/api/v1/kpis/overview');
        const { data } = (await answer.json()) as { data?: { asOf: string | null } };
        return data?.asOf;
      },
      { timeout: FIRST_SYNC_MS },
    )
    .toBeTruthy();
});

for (const [path, names] of Object.entries(CARDS)) {
  test(`every card of ${path} has data and says how recent it is`, async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await page.goto(path);

    for (const name of names) {
      const card = cardNamed(page, name);
      await expect(card.getByText(/^As of /)).toBeVisible();
      await expect(card.getByText('Stale')).toBeHidden();
    }
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('another warehouse loads other data, and the address keeps it', async ({ page }) => {
  await page.goto('/stock');
  await expect(cardNamed(page, 'Bins in use').getByText(/^As of /)).toBeVisible();
  const allBins = await countBins(page);
  const warehouses = page.getByRole('combobox', { name: 'Warehouse' });
  const second = (await warehouses.getByRole('option').nth(2).textContent()) ?? '';

  await expectRequest(page, { path: 'bin-utilization', query: { warehouseCode: second } }, () =>
    warehouses.selectOption({ label: second }),
  );

  await expect(page).toHaveURL(`/stock?warehouse=${second}`);
  await expect.poll(() => countBins(page)).toBeLessThan(allBins);

  await page.reload();
  await expect(warehouses).toHaveValue(second);
  await expect.poll(() => countBins(page)).toBeLessThan(allBins);

  // Other pages show the same warehouse.
  await page.getByRole('link', { name: 'Deliveries' }).click();
  await expect(page).toHaveURL(`/deliveries?warehouse=${second}`);

  await page.goBack();
  await page.goBack();
  await expect(warehouses).toHaveValue('');
});

test('another date range loads other data, and the address keeps it', async ({ page }) => {
  await page.goto('/warehouse-tasks');
  const throughput = cardNamed(page, 'Throughput');
  await expect(throughput.getByText(/per day in the last 7 days/)).toBeVisible();

  await expectRequest(
    page,
    { path: 'throughput', query: { bucket: 'hour', preset: 'today' } },
    () => chooseRange(page, 'Today'),
  );
  await expect(page).toHaveURL('/warehouse-tasks?range=today');
  await expect(throughput.getByRole('radio', { name: 'Hourly' })).toBeChecked();

  await page.getByRole('button', { name: /^Date range/ }).click();
  await page.getByLabel('First day').fill('2026-03-01');
  await page.getByLabel('Last day').fill('2026-03-10');
  await expectRequest(
    page,
    { path: 'throughput', query: { bucket: 'day', from: '2026-03-01', to: '2026-03-11' } },
    () => page.getByRole('button', { name: 'Apply' }).click(),
  );
  await expect(page).toHaveURL('/warehouse-tasks?from=2026-03-01&to=2026-03-10');

  await page.reload();
  await expect(page.getByRole('button', { name: 'Date range: Mar 1 – 10, 2026' })).toBeVisible();
});

test('a chart can be read as a table', async ({ page }) => {
  await page.goto('/warehouse-tasks');
  const throughput = cardNamed(page, 'Throughput');
  // The name says what a sighted person sees at first glance.
  await expect(chartIn(throughput)).toHaveAccessibleName(
    /^Throughput: stacked bar chart with 7 positions, from .+ to .+\.$/,
  );

  await throughput.getByRole('button', { name: 'View as table' }).click();

  const table = throughput.getByRole('table', { name: 'Throughput' });
  // A header and seven days.
  await expect(table.getByRole('row')).toHaveCount(8);
  await expect(table.getByRole('columnheader').first()).toHaveText('Day (UTC)');
  await expect(chartIn(throughput)).toHaveCount(0);

  await throughput.getByRole('button', { name: 'View as chart' }).click();
  await expect(chartIn(throughput)).toBeVisible();
});

test('a failed request says so, and can be repeated', async ({ page }) => {
  await page.route('**/api/v1/kpis/task-aging**', (route) => route.abort());
  await page.goto('/warehouse-tasks');
  const card = cardNamed(page, 'Open tasks by age');
  const retry = card.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeVisible();
  // The other cards don't care.
  await expect(cardNamed(page, 'Throughput').getByText(/^As of /)).toBeVisible();

  await page.unroute('**/api/v1/kpis/task-aging**');
  await retry.click();

  await expect(card.getByText(/^As of /)).toBeVisible();
});

function chartIn(card: Locator): Locator {
  return card.getByRole('application');
}

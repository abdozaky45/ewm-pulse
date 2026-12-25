import { expect, type Page, test } from '@playwright/test';

const PAGES = {
  '/': 'نظرة عامة',
  '/warehouse-tasks': 'مهام المستودع',
  '/stock': 'المخزون والخانات',
  '/deliveries': 'الشحنات',
  '/sync': 'المزامنة',
};
/** The app, systems, time zones, and the codes and units of SAP. */
const SAME_IN_BOTH =
  /^(ewm-pulse|SAP|API|UTC|PostgreSQL|Redis|English|[A-Z]{2,3}|[A-Z]+[\d-]+|localhost:\d+)$/;

const html = (page: Page) => page.locator('html');

/** Where the middle of the sidebar is, as a part of the width of the window. */
async function sidebarPosition(page: Page): Promise<number> {
  const box = await page.getByRole('complementary').boundingBox();
  const width = page.viewportSize()?.width ?? 1;
  return box ? (box.x + box.width / 2) / width : Number.NaN;
}

test('the switch turns the page around, and the choice survives a reload', async ({ page }) => {
  await page.goto('/stock');
  await expect(html(page)).toHaveAttribute('dir', 'ltr');
  expect(await sidebarPosition(page)).toBeLessThan(0.5);

  await page.getByRole('button', { name: 'العربية' }).click();

  const heading = page.getByRole('heading', { level: 1, name: PAGES['/stock'] });
  await expect(heading).toBeVisible();
  await expect(html(page)).toHaveAttribute('lang', 'ar');
  await expect(html(page)).toHaveAttribute('dir', 'rtl');
  expect(await sidebarPosition(page)).toBeGreaterThan(0.5);

  await page.reload();
  await expect(heading).toBeVisible();
  await expect(html(page)).toHaveAttribute('dir', 'rtl');

  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Stock & Bins' })).toBeVisible();
  await expect(html(page)).toHaveAttribute('dir', 'ltr');
});

test.describe('in a browser that is in Arabic', () => {
  test.use({ locale: 'ar-EG' });

  test('the app is, too, with its own font', async ({ page }) => {
    await page.goto('/');

    await expect(html(page)).toHaveAttribute('lang', 'ar');
    await expect
      .poll(() =>
        page.evaluate<boolean>(`document.fonts.check("16px 'IBM Plex Sans Arabic'", 'ب')`),
      )
      .toBe(true);
  });

  for (const [path, title] of Object.entries(PAGES)) {
    test(`${path} has no English words, and fits into the window`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      await expect(page.locator('[data-slot=skeleton]')).toHaveCount(0);

      const text = await page.locator('body').innerText();
      const words = text.match(/[a-z][\w/:.-]*\w/gi) ?? [];
      expect(words.filter((word) => !SAME_IN_BOTH.test(word))).toEqual([]);

      const [content, visible] = await page.evaluate<[number, number]>(
        '[document.documentElement.scrollWidth, document.documentElement.clientWidth]',
      );
      expect(content).toBe(visible);
    });
  }
});

for (const locale of ['en', 'ar']) {
  test.describe(`on a phone in ${locale}`, () => {
    test.use({ locale, viewport: { width: 390, height: 800 } });

    test('every group of a chart has its name, and none covers another', async ({ page }) => {
      await page.goto('/warehouse-tasks');
      // The only chart of this page with groups instead of days: under 1 hour, 1 to 4, 4 to 24, and more.
      const names = page.locator('.recharts-xAxis-tick-labels').nth(1).locator('text');
      await expect(names).toHaveCount(4, { timeout: 40_000 });

      const boxes = await Promise.all((await names.all()).map((name) => name.boundingBox()));
      const edges = boxes.map((box) => ({
        start: box?.x ?? 0,
        end: (box?.x ?? 0) + (box?.width ?? 0),
      }));
      for (const [index, { start }] of edges.entries()) {
        expect(start).toBeGreaterThan(edges[index - 1]?.end ?? 0);
      }
    });
  });
}

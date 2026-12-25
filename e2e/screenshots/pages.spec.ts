import { resolve } from 'node:path';

import { expect, type Page, test } from '@playwright/test';

const FOLDER = resolve(import.meta.dirname, '../../docs/screenshots');
const WIDTH = 1280;
const PAGES = {
  overview: '/',
  'warehouse-tasks': '/warehouse-tasks',
  'stock-and-bins': '/stock',
  deliveries: '/deliveries',
  sync: '/sync',
};

for (const [name, path] of Object.entries(PAGES)) {
  test(name, async ({ page }, { project }) => {
    await takePicture(page, path, `${name}-${project.name}`);
  });
}

test.describe('in Arabic', () => {
  test.use({ locale: 'ar' });

  test('overview', async ({ page }, { project }) => {
    await takePicture(page, PAGES.overview, `overview-ar-${project.name}`);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });
});

async function takePicture(page: Page, path: string, name: string): Promise<void> {
  await page.setViewportSize({ width: WIDTH, height: 800 });
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // By what it is and not by its label, which depends on the language.
  await expect(page.locator('[data-slot=skeleton]')).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);

  // As high as the page. A picture of more than the window would show where the sidebar ends.
  const height = await page.evaluate<number>('document.documentElement.scrollHeight');
  await page.setViewportSize({ width: WIDTH, height });
  await page.screenshot({ path: `${FOLDER}/${name}.png`, animations: 'disabled' });
}

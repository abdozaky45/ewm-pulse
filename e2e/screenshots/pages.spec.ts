import { resolve } from 'node:path';

import { expect, test } from '@playwright/test';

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
    await page.setViewportSize({ width: WIDTH, height: 800 });
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // Skeletons have this role, too.
    await expect(page.getByRole('status', { name: /^Loading/ })).toHaveCount(0);
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);

    // As high as the page. A picture of more than the window would show where the sidebar ends.
    const height = await page.evaluate<number>('document.documentElement.scrollHeight');
    await page.setViewportSize({ width: WIDTH, height });
    await page.screenshot({
      path: `${FOLDER}/${name}-${project.name}.png`,
      animations: 'disabled',
    });
  });
}

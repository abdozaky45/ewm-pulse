import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';

import { t } from '@/shared/i18n';
import { renderWithQuery } from '@/test/render-with-query';

import { AppRoutes } from './app-routes';
import { pages } from './pages';

// Loads the code of every page now. The first import of a page with charts takes seconds, which is
// longer than a test waits for a heading.
import.meta.glob('/src/features/*/index.ts', { eager: true });

function renderAt(path: string) {
  renderWithQuery(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  // These tests are about the routes, so the pages wait for their data.
  vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise(() => undefined));
});

it.each(pages)('opens $path', async ({ path, title }) => {
  renderAt(path);
  const label = t(title);

  expect(await screen.findByRole('heading', { level: 1, name: label })).toBeInTheDocument();
  expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(label);
});

it('goes to a page from the sidebar', async () => {
  renderAt('/');
  const sidebar = within(screen.getByRole('navigation', { name: 'Main' }));

  await userEvent.click(sidebar.getByRole('link', { name: 'Deliveries' }));

  expect(await screen.findByRole('heading', { level: 1, name: 'Deliveries' })).toBeInTheDocument();
});

it('keeps the filters on the way to another page', () => {
  renderAt('/?warehouse=WH01&range=today&other=1');
  const sidebar = within(screen.getByRole('navigation', { name: 'Main' }));

  expect(sidebar.getByRole('link', { name: 'Stock & Bins' })).toHaveAttribute(
    'href',
    '/stock?warehouse=WH01&range=today',
  );
  expect(screen.getByRole('link', { name: 'ewm-pulse' })).toHaveAttribute(
    'href',
    '/?warehouse=WH01&range=today',
  );
});

it('has filters only where they change something', () => {
  renderAt('/stock');
  expect(screen.getByRole('group', { name: 'Filters' })).toBeInTheDocument();
  cleanup();

  renderAt('/sync');
  expect(screen.queryByRole('group', { name: 'Filters' })).not.toBeInTheDocument();
});

it('answers an unknown address with the 404 page and a way back', async () => {
  renderAt('/nope');
  expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();

  await userEvent.click(screen.getByRole('link', { name: 'Go to the overview' }));

  expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
});

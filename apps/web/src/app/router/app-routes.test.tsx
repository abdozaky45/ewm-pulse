import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import { AppRoutes } from './app-routes';
import { pages } from './pages';

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

it.each(pages)('opens $label from its address', async ({ path, label }) => {
  renderAt(path);

  expect(await screen.findByRole('heading', { level: 1, name: label })).toBeInTheDocument();
  expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(label);
});

it('goes to a page from the sidebar', async () => {
  renderAt('/');
  const sidebar = within(screen.getByRole('navigation', { name: 'Main' }));

  await userEvent.click(sidebar.getByRole('link', { name: 'Deliveries' }));

  expect(await screen.findByRole('heading', { level: 1, name: 'Deliveries' })).toBeInTheDocument();
});

it('answers an unknown address with the 404 page and a way back', async () => {
  renderAt('/nope');
  expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();

  await userEvent.click(screen.getByRole('link', { name: 'Go to the overview' }));

  expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
});

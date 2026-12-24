import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';

import { lazyPage } from '../router/lazy-page';
import { PageBoundary } from './page-boundary';
import { RootBoundary } from './root-boundary';

let broken: boolean;

function FragilePage() {
  if (broken) {
    throw new Error('boom');
  }
  return <h1>Fragile page</h1>;
}

const MissingPage = lazyPage(() => Promise.reject(new TypeError('Failed to fetch')));

/** Two pages next to each other in the same shell, as in the app. */
function renderPages(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Link to="/healthy">Go to the healthy page</Link>
      <Routes>
        <Route
          path="/fragile"
          element={
            <PageBoundary>
              <FragilePage />
            </PageBoundary>
          }
        />
        <Route
          path="/missing"
          element={
            <PageBoundary>
              <Suspense>
                <MissingPage />
              </Suspense>
            </PageBoundary>
          }
        />
        <Route
          path="/healthy"
          element={
            <PageBoundary>
              <h1>Healthy page</h1>
            </PageBoundary>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  broken = true;
  // React reports caught errors on the console.
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

it('recovers a crashed page with "Try again"', async () => {
  renderPages('/fragile');
  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');

  broken = false;
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

  expect(screen.getByRole('heading', { name: 'Fragile page' })).toBeInTheDocument();
});

it('leaves the rest of the app usable when a page crashes', async () => {
  renderPages('/fragile');

  await userEvent.click(screen.getByRole('link', { name: 'Go to the healthy page' }));

  expect(screen.getByRole('heading', { name: 'Healthy page' })).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('offers to reload when the code of a page does not load', async () => {
  renderPages('/missing');

  expect(await screen.findByRole('alert')).toHaveTextContent('This page could not be loaded');
  expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
});

it('catches an error outside any page at the root', async () => {
  render(
    <RootBoundary>
      <FragilePage />
    </RootBoundary>,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');

  broken = false;
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

  expect(screen.getByRole('heading', { name: 'Fragile page' })).toBeInTheDocument();
});

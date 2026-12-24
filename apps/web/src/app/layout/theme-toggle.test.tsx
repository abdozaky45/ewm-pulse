import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { ThemeToggle } from './theme-toggle';

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => new EventTarget());
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

it('switches the theme and remembers the choice', async () => {
  render(<ThemeToggle />);

  await userEvent.click(screen.getByRole('button', { name: 'Use dark theme' }));

  expect(document.documentElement).toHaveClass('dark');
  expect(localStorage.getItem('theme')).toBe('dark');
  expect(await screen.findByRole('button', { name: 'Use light theme' })).toBeInTheDocument();
});

it('still switches when the browser blocks storage', async () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('blocked', 'SecurityError');
  });
  render(<ThemeToggle />);

  await userEvent.click(screen.getByRole('button', { name: 'Use dark theme' }));

  expect(document.documentElement).toHaveClass('dark');
});

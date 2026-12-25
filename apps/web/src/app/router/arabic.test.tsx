import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';

import { t } from '@/shared/i18n';
import { errorResponse } from '@/test/api-responses';
import { switchToArabic, untranslatedWords } from '@/test/arabic';
import { answerWithExamples } from '@/test/example-answers';
import { renderWithQuery } from '@/test/render-with-query';

import { AppRoutes } from './app-routes';
import { pages } from './pages';

// As in app-routes.test.tsx: the first import takes longer than a test waits.
import.meta.glob('/src/features/*/index.ts', { eager: true });

/** Names of systems that only the Sync page has. */
const NAMES = ['localhost:3110', 'PostgreSQL', 'Redis', 'request-1'];

let fetchMock: MockInstance<typeof fetch>;

function open(path: string) {
  renderWithQuery(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

const placeholders = () => screen.queryAllByRole('status', { name: /تحميل|التحقق/ });

beforeEach(() => {
  fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(answerWithExamples);
});

describe.each(pages)('in Arabic, $path', ({ path, title }) => {
  beforeEach(switchToArabic);

  it('has no English words left', async () => {
    open(path);

    expect(await screen.findByRole('heading', { level: 1, name: t(title) })).toBeInTheDocument();
    await waitFor(() => {
      expect(placeholders()).toEqual([]);
    });
    expect(screen.queryAllByRole('alert')).toEqual([]);
    expect(untranslatedWords(document.body, NAMES)).toEqual([]);

    for (const button of screen.queryAllByRole('button', { name: t('card.viewAsTable') })) {
      await userEvent.click(button);
    }
    expect(untranslatedWords(document.body, NAMES)).toEqual([]);
  });

  it('has none while it loads, and none when that fails', async () => {
    let fail: () => void = () => undefined;
    const failure = new Promise<void>((resolve) => {
      fail = resolve;
    });
    fetchMock.mockImplementation(async () => {
      await failure;
      return errorResponse(500, { code: 'INTERNAL_ERROR', message: 'Only in English.' });
    });
    open(path);

    await screen.findByRole('heading', { level: 1, name: t(title) });
    expect(placeholders()).not.toEqual([]);
    expect(untranslatedWords(document.body, NAMES)).toEqual([]);

    fail();
    expect(await screen.findAllByRole('alert')).not.toEqual([]);
    expect(untranslatedWords(document.body, NAMES)).toEqual([]);
  });
});

it('has an Arabic 404 page', () => {
  switchToArabic();
  open('/nope');

  expect(screen.getByRole('heading', { level: 1, name: 'الصفحة غير موجودة' })).toBeInTheDocument();
  expect(untranslatedWords(screen.getByRole('main'))).toEqual([]);
});

describe('the switch in the header', () => {
  it('turns the whole page around, and remembers that', async () => {
    open('/stock');
    await screen.findByRole('heading', { level: 1, name: 'Stock & Bins' });

    const button = screen.getByRole('button', { name: 'العربية' });
    await userEvent.click(button);

    const heading = await screen.findByRole('heading', { level: 1, name: 'المخزون والخانات' });
    expect(heading).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    expect(localStorage.getItem('language')).toBe('ar');
    const sidebar = within(screen.getByRole('navigation', { name: 'القائمة الرئيسية' }));
    expect(sidebar.getByRole('link', { name: 'الشحنات' })).toBeInTheDocument();
    // Somebody with a keyboard stays where they are.
    expect(button).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'English' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Stock & Bins' }),
    ).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
    expect(localStorage.getItem('language')).toBe('en');
    // So the search for English words does find them.
    expect(untranslatedWords(screen.getByRole('main'))).toContain('Stock');
  });

  it('still works when the browser blocks storage', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    open('/nope');

    await userEvent.click(screen.getByRole('button', { name: 'العربية' }));

    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  });
});

import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import type { FreshData } from '@/shared/ui/freshness';

import { failed, loaded, loading, type QueryStub } from './queries';

export function renderAt(ui: ReactElement, address = '/'): void {
  render(<MemoryRouter initialEntries={[address]}>{ui}</MemoryRouter>);
}

export function cardNamed(title: string) {
  return within(screen.getByRole('group', { name: title }));
}

/** What the table of a chart says, line by line. jsdom has no layout, so the chart itself is not drawn there. */
export async function readTable(title: string): Promise<(string | null)[][]> {
  await userEvent.click(cardNamed(title).getByRole('button', { name: 'View as table' }));
  return rowsOf(title);
}

export function rowsOf(title: string): (string | null)[][] {
  return cardNamed(title)
    .getAllByRole<HTMLTableRowElement>('row')
    .map((row) => Array.from(row.cells, ({ textContent }) => textContent));
}

interface CardStates<T extends FreshData> {
  title: string;
  card: ReactElement;
  /** Makes the hook of the card, which the test has replaced, return this. */
  answer: (query: QueryStub<T>) => void;
  data: T;
  /** An answer without anything to show, and what the card says then. Not for a card that shows a zero. */
  empty?: { data: T; message: string | RegExp };
}

/** The states that every card must handle, whatever it shows. What it shows is up to the test of the card. */
export function describeCardStates<T extends FreshData>({
  title,
  card,
  answer,
  data,
  empty,
}: CardStates<T>): void {
  describe(`${title}, like every card,`, () => {
    const show = (query: QueryStub<T>) => {
      cleanup();
      answer(query);
      renderAt(card);
      return cardNamed(title);
    };

    it('has a placeholder while it loads', () => {
      expect(show(loading).getByRole('status', { name: `Loading ${title}` })).toBeInTheDocument();
    });

    it('says how recent its data is, and whether that is too old', () => {
      expect(
        show(loaded(data)).getByText(/^As of Mar 18, 12:58 Europe\/Berlin$/),
      ).toBeInTheDocument();
      expect(cardNamed(title).queryByText('Stale')).not.toBeInTheDocument();

      expect(show(loaded({ ...data, stale: true })).getByText('Stale')).toBeInTheDocument();
    });

    it('explains an error and tries again', async () => {
      const refetch = vi.fn(() => Promise.resolve());
      const failedCard = show(failed(refetch));

      expect(failedCard.getByRole('alert')).toHaveTextContent('Something went wrong on our side.');
      await userEvent.click(failedCard.getByRole('button', { name: 'Try again' }));
      expect(refetch).toHaveBeenCalledTimes(1);
    });

    it('claims nothing before the first sync, when everything is zero', () => {
      const card = show(loaded({ ...(empty?.data ?? data), asOf: null, stale: true }));

      expect(card.getByText('Not synced yet')).toBeInTheDocument();
      // A chart or a table says so. A tile has only a number.
      expect(
        card.getByText(/^(Not all of the data for this has been synced yet\.|–)$/),
      ).toBeVisible();
      expect(card.queryByRole('button', { name: 'View as table' })).not.toBeInTheDocument();
      if (empty) {
        expect(card.queryByText(empty.message)).not.toBeInTheDocument();
      }
    });

    if (empty) {
      it('explains why it is empty', () => {
        expect(show(loaded(empty.data)).getByText(empty.message)).toBeInTheDocument();
        expect(cardNamed(title).queryByRole('button')).not.toBeInTheDocument();
      });
    }
  });
}

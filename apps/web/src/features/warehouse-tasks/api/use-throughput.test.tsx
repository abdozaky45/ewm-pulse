import { screen } from '@testing-library/react';
import { beforeEach, expect, it, type MockInstance, vi } from 'vitest';

import { successResponse } from '@/test/api-responses';
import { FRESH } from '@/test/queries';
import { renderWithQuery } from '@/test/render-with-query';

import { type ThroughputQuery, useThroughput } from './use-throughput';

let fetchMock: MockInstance<typeof fetch>;

beforeEach(() => {
  fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() => Promise.resolve(successResponse({ ...FRESH, total: 7 })));
});

function Total(query: ThroughputQuery) {
  return <p>{useThroughput(query).data?.total}</p>;
}

it.each<[string, ThroughputQuery, string]>([
  [
    'a preset',
    { warehouseCode: 'WH01', range: { preset: 'today' }, bucket: 'hour' },
    'warehouseCode=WH01&bucket=hour&preset=today',
  ],
  [
    'two days, with the end as the API understands it',
    { warehouseCode: undefined, range: { from: '2026-02-01', to: '2026-02-28' }, bucket: 'day' },
    'bucket=day&from=2026-02-01&to=2026-03-01',
  ],
])('asks for %s', async (_, query, search) => {
  renderWithQuery(<Total {...query} />);

  expect(await screen.findByText('7')).toBeInTheDocument();
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([`/api/v1/kpis/throughput?${search}`]);
});

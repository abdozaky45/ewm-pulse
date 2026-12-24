import { expect, it } from 'vitest';

import { readEnv } from './env.ts';

it('has defaults, also for empty values', () => {
  expect(readEnv({ SAP_MOCK_SEED: '', SAP_MOCK_TIME_SCALE: '' })).toEqual({
    SAP_MOCK_HOST: 'localhost',
    SAP_MOCK_PORT: 3110,
    SAP_MOCK_SEED: 1,
    SAP_MOCK_SIZE: 'medium',
    SAP_MOCK_TIME_SCALE: 1,
  });
});

it('names every variable with a bad value', () => {
  // Time that stands still or goes back is not something SAP does.
  const bad = { SAP_MOCK_PORT: '0', SAP_MOCK_SIZE: 'huge', SAP_MOCK_TIME_SCALE: '0' };

  expect(() => readEnv(bad)).toThrow(/SAP_MOCK_PORT[^]*SAP_MOCK_SIZE[^]*SAP_MOCK_TIME_SCALE/);
});

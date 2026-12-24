import { expect, it } from 'vitest';

import { readEnv } from './env.ts';

it('has defaults, also for empty values', () => {
  expect(readEnv({ SAP_MOCK_SEED: '' })).toEqual({
    SAP_MOCK_HOST: 'localhost',
    SAP_MOCK_PORT: 3110,
    SAP_MOCK_SEED: 1,
    SAP_MOCK_SIZE: 'medium',
  });
});

it('names every variable with a bad value', () => {
  expect(() => readEnv({ SAP_MOCK_PORT: '0', SAP_MOCK_SIZE: 'huge' })).toThrow(
    /SAP_MOCK_PORT[^]*SAP_MOCK_SIZE/,
  );
});

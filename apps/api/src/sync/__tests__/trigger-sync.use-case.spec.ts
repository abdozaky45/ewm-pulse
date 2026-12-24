import { testConfig } from '../../../test/support/test-app';
import { TriggerSyncUseCase } from '../application/trigger-sync.use-case';
import { SYNC_ENTITIES } from '../domain/sync-run';
import type { SyncJob } from '../ports/queue.port';

function createUseCase(env: Record<string, string> = { SYNC_ENABLED: 'true' }) {
  const add = jest.fn((job: SyncJob) => Promise.resolve(job.entity !== 'storageBins'));
  return { add, trigger: new TriggerSyncUseCase({ start: jest.fn(), add }, testConfig(env)) };
}

it('queues everything', async () => {
  const { add, trigger } = createUseCase();

  const { queued, alreadyQueued } = await trigger.execute({ mode: 'full' });

  expect(add.mock.calls.map(([job]) => job)).toEqual(
    SYNC_ENTITIES.map((entity) => ({ entity, mode: 'full' })),
  );
  expect(queued).toEqual(SYNC_ENTITIES.filter((entity) => entity !== 'storageBins'));
  expect(alreadyQueued).toEqual(['storageBins']);
});

it('queues one entity', async () => {
  const { trigger } = createUseCase();

  expect(await trigger.execute({ entity: 'warehouseTasks', mode: 'delta' })).toEqual({
    queued: ['warehouseTasks'],
    alreadyQueued: [],
  });
});

it('refuses where nobody may start a sync by hand', async () => {
  const { add, trigger } = createUseCase({
    SYNC_ENABLED: 'true',
    SYNC_MANUAL_TRIGGER_ENABLED: 'false',
  });

  await expect(trigger.execute({ mode: 'delta' })).rejects.toMatchObject({
    kind: 'forbidden',
    code: 'SYNC_TRIGGER_DISABLED',
  });
  expect(add).not.toHaveBeenCalled();
});

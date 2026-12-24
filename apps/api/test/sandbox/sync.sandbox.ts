import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { DatabaseContext } from '../../src/shared/database/database-context';
import { SYNC_ENTITIES, type SyncEntity, SyncEntityUseCase } from '../../src/sync';
import { startIntegrationApp } from '../integration/support/integration-app';
import { isSandboxEnabled } from './is-enabled';

/**
 * Copies everything that the sandbox has into an empty database, which is gone afterwards. Run it with
 * `pnpm test:sandbox`.
 */
(isSandboxEnabled() ? describe : describe.skip)('a sync with the SAP sandbox', () => {
  const report = [row('', 'runs', 'fetched', 'stored', 'seconds', 'second sync', 'stored')];
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await startIntegrationApp({
      SAP_ADAPTER: 'sandbox',
      SAP_SANDBOX_API_KEY: process.env.SAP_SANDBOX_API_KEY ?? '',
    });
  });

  afterAll(async () => {
    process.stdout.write(
      `\nEverything, and then only the changes where SAP can tell them:\n${report.join('\n')}\n`,
    );
    await app.close();
  });

  // The warehouses come first, so all others find them in the database.
  it.each(SYNC_ENTITIES)('%s', async (entity) => {
    const full = await sync(entity, 'full');
    const delta = await sync(entity, 'delta');
    report.push(
      row(
        entity,
        full.runs,
        full.fetched,
        full.stored,
        (full.durationMs / 1_000).toFixed(1),
        delta.fetched,
        delta.stored,
      ),
    );

    // Each record has a key of its own, and nothing about it differs the second time.
    expect(full.fetched).toBeGreaterThan(0);
    expect(full).toMatchObject({ stored: full.fetched, skipped: 0, deleted: 0 });
    expect(delta).toMatchObject({ stored: 0, skipped: delta.fetched, deleted: 0 });
  });

  /** @returns the runs of all warehouses, added up. */
  async function sync(entity: SyncEntity, mode: 'full' | 'delta') {
    const { syncRun } = app.get(DatabaseContext).client;
    const before = await syncRun.findMany({ select: { id: true } });
    await app.get(SyncEntityUseCase).execute({ entity, mode });

    const { _count: runs, _sum: sum } = await syncRun.aggregate({
      where: { id: { notIn: before.map(({ id }) => id) } },
      _count: true,
      _sum: {
        fetchedCount: true,
        storedCount: true,
        skippedCount: true,
        deletedCount: true,
        durationMs: true,
      },
    });
    return {
      runs,
      fetched: sum.fetchedCount ?? 0,
      stored: sum.storedCount ?? 0,
      skipped: sum.skippedCount ?? 0,
      deleted: sum.deletedCount ?? 0,
      durationMs: sum.durationMs ?? 0,
    };
  }
});

function row(name: string, ...cells: readonly (string | number)[]): string {
  return `  ${name.padEnd(18)}${cells.map((cell) => String(cell).padStart(14)).join('')}`;
}

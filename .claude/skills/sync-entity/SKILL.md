---
name: sync-entity
description: Keep a copy of a new kind of SAP EWM record in PostgreSQL end to end - choosing the strategy, the table, the store, the schedule, the Sync page and the tests. Use for every change to what the background sync in apps/api/src/sync stores, including a new column of an entity that is already synced.
---

# Sync a new entity

The example to follow is storage bins: a warehouse has them, SAP can list changes, and those miss something.
Paths start at `apps/api/src/sync/`, unless they start with `apps/`, `docs/` or `.env`.

For a new field on an entity that is synced already, see [the end](#a-new-field-on-an-existing-entity).

## 1. Read it through the port

`SapEwmPort` needs a `list…` method for it. If there is none, do the `ewm-adapter` skill first. The sync
knows nothing about OData or SAP's names.

## 2. Choose the strategy

Read `docs/sap/sync-strategy.md`, and answer these from the primer and the sandbox, not from memory:

| Question                                                | If yes                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------- |
| Can SAP list what has changed?                          | Pass `changesOf`. If not, leave it out: every run is full     |
| Can a record change without its time of change?         | Let the port ask a second question, or set `needsFullSync`    |
| Can SAP delete one?                                     | Set `needsFullSync`; `domain/full-sync-rule.ts` has two rules |
| Does a KPI need the past, and SAP only has the present? | Keep a history in `complete`, and trim it in `cleanUp`        |

`changesOf` returns **every** time in a record that the port filters by. The watermark is the latest of them.
Only a full sync notices that SAP has a record no more.

Add a row to the table in `docs/sap/sync-strategy.md`.

## 3. Table

Follow the `prisma-model` skill, with `apps/api/prisma/schema/storage-bin.prisma` as the example. A synced
table has:

- `warehouseCode` and SAP's key, with `@@unique` on both together
- the fields of the domain type, under the same names. `VarChar` with SAP's length, from `$metadata`
- `contentHash`, `firstSeenAt`, `lastSeenAt` and `deletedAt`, as in every other table there
- an index only for a query that exists or that the current phase needs

Add the entity to the enum `SyncEntity` in `apps/api/prisma/schema/sync-run.prisma`, in the same migration.

## 4. Store

1. Write `persistence/tables/<name>.table.ts`: the key, how to find rows by it, and how a record becomes a
   row. `PrismaRecordStore` does the rest: hashes, what to write or to skip, and deleted records.
2. Add the store to `ports/record-stores.port.ts` and to `persistence/prisma-record-stores.ts`.

Records inside another one, such as the items of a delivery, belong to it: part of its hash, and written in
the same transaction. See `persistence/tables/delivery-order.table.ts`.

## 5. Wire it up

1. Add the entity to `SYNC_ENTITIES` in `domain/sync-run.ts`. From now on `pnpm --filter api typecheck` lists
   what is missing.
2. Describe it in `application/entity-syncs.ts` with `perWarehouse({ store, read, changesOf, … })`.
3. Add `SYNC_<NAME>_EVERY_MINUTES` to `apps/api/src/shared/config/sync-env.ts`, and to `.env.example`. Choose it
   by how old the data may be, and by how much a run reads.
4. Run `pnpm contracts:generate`, and give it a name in `ENTITY_LABELS` in
   `apps/web/src/features/sync/components/labels.ts`. The Sync page has no other list of entities.

There is nothing to do for the queue, the schedule, the runs, the watermark or the API. Don't start a sync
or call SAP from anywhere else, and don't write to the table outside its store.

## 6. Tests

`pnpm --filter api typecheck` also names the test helpers that have to know the entity:

- `__tests__/support/in-memory-sync.ts`: a store in memory, for the unit tests
- `apps/api/test/integration/support/stored-records.ts`: how to read it from the database, and from SAP

`apps/api/test/integration/sync.spec.ts` then tests it with every other entity: a first sync stores
everything, a second one writes nothing, and the copy equals what SAP has. Add a test of your own only for
what is special about it, such as a history. `apps/api/test/sandbox/sync.sandbox.ts` includes it, too.

The number of entities is in `e2e/tests/smoke.spec.ts`.

## A new field on an existing entity

1. Do the steps for a field in the `ewm-adapter` skill.
2. Add the column in a migration. It must be nullable, or have a default for the rows that exist.
3. The field is part of the content hash, so the next **full** sync writes every row again. Changes alone would
   leave it empty in old records. After the deployment, start one with
   `POST /api/v1/sync/trigger` and `{ "entity": "…", "mode": "full" }`, or wait for the next one: the table in
   `docs/sap/sync-strategy.md` says when.

## Done when

- `pnpm check` and `pnpm test:integration` pass, and `pnpm contracts:generate` changes nothing.
- With `pnpm dev`, the Sync page shows the entity as "Up to date", with a number of records, and its second
  run has "Unchanged" but not "Written" records.
- With a key in `.env`, `pnpm test:sandbox` syncs it from SAP.

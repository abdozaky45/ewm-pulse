---
name: prisma-model
description: Add or change a Prisma model in apps/api, covering file and naming conventions, the migration steps, and writing related records in one transaction. Use for any change to the database schema.
---

# Prisma model

The example to follow is `apps/api/prisma/schema/sync-run.prisma`. A copy of something from SAP needs more than
a table: start with the `sync-entity` skill, whose example is `storage-bin.prisma`.

## Conventions

- **One model per file** in `apps/api/prisma/schema/`, named after the model in kebab-case. An enum
  lives with the model that uses it.
- **Names:** camelCase in Prisma, snake_case in PostgreSQL. Add `@map("started_at")` to every field of
  more than one word, `@@map("sync_runs")` (plural) to the model and `@@map("sync_run_status")` to an
  enum. Enum values are lowercase.
- **Primary key:** `id String @id @default(uuid(7)) @db.Uuid`. Version 7 sorts by creation time.
- **Text:** `@db.VarChar(n)` when there is a real limit, `@db.Text` when there is not.
- **Time:** `DateTime @db.Timestamptz(3)`, always with a time zone.
- **Foreign keys:** `@db.Uuid`, an explicit `onDelete`, and an index. PostgreSQL does not add one.
- **Business keys** get `@@unique`. A rule that only the code enforces fails under concurrency.
- **Other indexes** only for a query that exists.
- **Quantities** are `Decimal` with the digits of the source, never `Float`.
- Write a `///` comment where the name does not say everything, such as when a field is null.

## Migration

Start the database with `docker compose up -d --wait`, then:

1. Edit the schema, and create the migration without applying it:

   ```bash
   pnpm --filter api db:migrate --create-only --name add_warehouse
   ```

2. Read the new `migration.sql` in `apps/api/prisma/migrations/`. Prisma writes a rename as a drop and
   a create, which loses the data: change it to `ALTER TABLE ... RENAME`. A new required column on a
   table with rows needs a default or a backfill.
3. Apply it and update the client:

   ```bash
   pnpm --filter api db:deploy
   pnpm --filter api db:generate
   ```

4. Commit the schema and the migration together. Never edit a migration that is already committed; add
   another one.

Don't use `prisma db push`, because it leaves no migration. `prisma migrate reset` deletes all data, so
ask before running it.

## Reading and writing

- Only `persistence/` and `adapters/` may use Prisma, and only through `DatabaseContext` in
  `apps/api/src/shared/database/database-context.ts`. `PrismaService` is private to its module.
- Records that belong together are written in one transaction. The use case decides, through the
  `TransactionRunner` port, and every repository it calls takes part. From
  `apps/api/src/sync/application/run-sync.use-case.ts`, shortened:

  ```ts
  // All of it or nothing: a watermark must never be ahead of what is stored.
  await this.transactions.run(async () => {
    const deleted = await sync.removeUnseen(warehouseCode, startedAt);
    await this.watermarks.save(key, advanceWatermark(watermark, read));
    await this.runs.finish(run.id, { ...outcome(), counts: { ...counts, deleted } });
  });
  ```

- Don't call SAP, Redis or a queue inside `run`. The transaction stays open while they answer, and
  their effects are not rolled back.
- Thousands of rows are written with `createMany`, in statements of a few hundred. PostgreSQL accepts at most
  65,535 values in one, and `apps/api/src/sync/persistence/prisma-record-store.ts` shows how.
- Let the database enforce uniqueness, and turn its error into ours in the repository. `P2002` is a
  unique violation, and `Prisma` comes from `apps/api/src/shared/database/generated/client`:

  ```ts
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    throw Errors.conflict('This warehouse already exists.', { cause: error });
  }
  ```

## Tests

Test every repository against a real PostgreSQL, in `apps/api/test/integration/`. A mocked client can't
find a wrong query, a missing constraint or a transaction that doesn't roll back. Follow
`sync-run.spec.ts` there: `startIntegrationApp` starts the app, and `emptyDatabase` runs before each
test. Run them with `pnpm test:integration`, which needs Docker but not `docker compose`.

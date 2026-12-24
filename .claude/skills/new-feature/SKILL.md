---
name: new-feature
description: Scaffold a new backend feature folder in apps/api/src with the agreed layout, ports, wiring and tests. Use when adding a new area of behaviour to the API, before writing its first use case or endpoint.
---

# New feature

A feature is one folder in `apps/api/src/` that owns everything about itself. Copy the shape of
`apps/api/src/health/`, the reference example. It has no data of its own; for that, look at
`apps/api/src/sync/`.

## Before you start

- Check that it is a feature, not part of an existing one. Name it after the subject in kebab-case,
  such as `sync`, not after a role or a screen.
- If it stores data, add the model first with the `prisma-model` skill.
- For its routes, use the `new-endpoint` skill.

## Layout

One level deep. Create a folder only when it has a file to hold.

| Path                              | Example in `health/`                         | Holds                                         |
| --------------------------------- | -------------------------------------------- | --------------------------------------------- |
| `controller/<name>.controller.ts` | `controller/health.controller.ts`            | HTTP only: receive, delegate, return          |
| `dto/<name>.dto.ts`               | `dto/readiness.dto.ts`                       | Request and response shapes                   |
| `application/<verb>.use-case.ts`  | `application/check-readiness.use-case.ts`    | One use case, with one `execute` method       |
| `domain/<name>.ts`                | none; see `sync/domain/watermark.ts`         | Business rules in plain TypeScript            |
| `ports/<name>.port.ts`            | `ports/database-probe.port.ts`               | An abstract class, which is also its DI token |
| `persistence/prisma-<name>.ts`    | none; see `sync/persistence/`                | Implementations of ports that store our data  |
| `adapters/<technology>-<name>.ts` | `adapters/ioredis-redis.probe.ts`            | Implementations of other ports                |
| `__tests__/<file>.spec.ts`        | `__tests__/check-readiness.use-case.spec.ts` | Unit tests                                    |
| `<name>.module.ts`                | `health.module.ts`                           | The only place that connects ports to classes |
| `index.ts`                        | `index.ts`                                   | What other features may import                |

## Steps

The code below is from `sync`, shortened.

1. **Port.** Describe what the use case needs in its own words. No Prisma, HTTP or vendor types.

   ```ts
   // ports/sync-run.repository.port.ts
   export abstract class SyncRunRepository {
     abstract start(run: NewSyncRun): Promise<{ id: string }>;
   }
   ```

2. **Implementation.** Reach the database only through `DatabaseContext`, so that the repository joins
   a running transaction.

   ```ts
   // persistence/prisma-sync-run.repository.ts
   @Injectable()
   export class PrismaSyncRunRepository extends SyncRunRepository {
     constructor(private readonly database: DatabaseContext) {
       super();
     }

     start(run: NewSyncRun): Promise<{ id: string }> {
       return this.database.client.syncRun.create({ data: run, select: { id: true } });
     }
   }
   ```

3. **Use case.** Inject ports, never implementations. Report expected failures with `Errors` from
   `apps/api/src/shared/errors/errors.ts`. If it writes several records that belong together, inject
   `TransactionRunner`; see the `prisma-model` skill.

4. **Module.** Bind each port to its implementation.

   ```ts
   @Module({
     imports: [EwmModule],
     controllers: [SyncController],
     providers: [RunSyncUseCase, { provide: SyncRunRepository, useClass: PrismaSyncRunRepository }],
   })
   export class SyncModule {}
   ```

5. **Public surface.** Export the module from `index.ts`. Add a port or type there only when another
   feature needs it, and export the port from the Nest module too. ESLint rejects any import that goes
   past another feature's `index.ts`, and any import from a feature inside `src/shared`.

6. **Register it.** Add the module to `apps/api/src/app.module.ts`, imported from `./<feature>`. Its
   routes are served under `/api/v1`.

7. **Test.** Give the use case plain objects in place of its ports, as
   `health/__tests__/check-readiness.use-case.spec.ts` does. No Nest testing module is needed.
   Test repositories against a real database; see the `prisma-model` skill.

## Done when

- `pnpm check` passes.
- `application` and `domain` import nothing from `persistence`, `adapters`, `controller` or Prisma.
- No folder is empty, and nothing is exported that nobody uses.

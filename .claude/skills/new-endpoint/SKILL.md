---
name: new-endpoint
description: Checklist for adding or changing a REST endpoint in apps/api, covering the controller, DTOs, use case, response envelope, errors, validation, OpenAPI and tests. Use for every new route.
---

# New endpoint

The feature folder must exist; if not, start with the `new-feature` skill. The example to follow is
`apps/api/src/health/controller/health.controller.ts`.

## 1. Path

Write `@Controller('sync-runs')`: plural, kebab-case, without a prefix. The route is then served at
`/api/v1/sync-runs`, because `apps/api/src/create-app.ts` makes version 1 the default. Don't use
`VERSION_NEUTRAL`; it is only for infrastructure routes such as health.

To change a route that clients already use in a way that breaks them, add the new behaviour beside it
with `@Version('2')`.

## 2. Request

Validate bodies and queries with class-validator in `dto/`. The global pipe in
`apps/api/src/shared/http/validation.pipe.ts` does the rest: it returns every problem with its field
path, and rejects properties the DTO does not declare.

```ts
export class StartSyncRunDto {
  @ApiProperty({ maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  adapter!: string;
}
```

- Query values arrive as strings. Convert numbers with `@Type(() => Number)`.
- Nested objects need `@ValidateNested()` and `@Type(() => ItemDto)`, or they are not checked.
- **Route parameters:** name ours `id` or `<something>Id`. The pipe then requires a UUID and answers
  400 by itself, so `@Param('id') id: string` is enough. Name an identifier from another system
  differently, such as `warehouseCode`, because it is not a UUID.

## 3. Use case

One file in `application/`, one `execute` method. It takes and returns plain types, not DTOs. The
controller must not contain a decision that a use case could make.

## 4. Response

Return an envelope from `apps/api/src/shared/http/envelope.ts`. It also sets the status.

| Return                                             | Status | Use for                 |
| -------------------------------------------------- | ------ | ----------------------- |
| `ok(data)`                                         | 200    | Reads, updates, actions |
| `created(data)`                                    | 201    | A new record            |
| `paginated(items, { page, pageSize, totalItems })` | 200    | Lists that can grow     |

Clients receive `{ data, meta }`, where `meta` has `requestId`, `timestamp` and, for lists,
`pagination`.

Give the response a DTO in `dto/` that implements the use case's result type, as
`health/dto/readiness.dto.ts` does. Never return a Prisma record as it is: choose the fields.

## 5. Errors

Throw `Errors.*` from `apps/api/src/shared/errors/errors.ts`, never a Nest `HttpException`.

```ts
throw Errors.notFound('Sync run not found.', {
  code: 'SYNC_RUN_NOT_FOUND',
  diagnostics: { id },
});
```

- The message, `code` and `details` are sent to the client. Keep them free of internals.
- `diagnostics` and `cause` are only logged.
- Anything else that is thrown becomes a 500 without an explanation.

## 6. OpenAPI

```ts
@Get(':id')
@ApiOperation({ summary: 'Get one sync run' })
@ApiEnvelope(SyncRunDto)
@ApiErrors(400, 404)
async find(@Param('id') id: string): Promise<Envelope<SyncRunDto>> {
  return ok(await this.findSyncRun.execute(id));
}
```

- Put `@ApiTags` on the controller and `@ApiProperty` on every DTO field.
- Use `@ApiEnvelope(Dto, { status: 201 })` with `created()`, and `{ paginated: true }` with
  `paginated()`. Both decorators are in `apps/api/src/shared/openapi/api-envelope.decorator.ts`.
- List every error the route can answer with in `@ApiErrors`.
- Run `pnpm contracts:generate` and commit the result with your change. The web app gets its types from
  there.

## 7. Tests

- **Use case:** a unit test per outcome, including each error it throws.
- **Route:** a test in `apps/api/test/` with the full `/api/v1` path, using `startTestApp` and
  `app.inject` as `test/health.spec.ts` does. PostgreSQL and Redis are not available there.
- **Queries:** an integration test against a real database; see the `prisma-model` skill.
- Don't repeat what `test/http.spec.ts` already proves for every route: the envelope, validation
  format, bad IDs, unknown routes and request IDs.

## Done when

- `pnpm check` passes.
- The route is listed at `/docs` with its `/api/v1` path, and in
  `packages/contracts/src/openapi.generated.ts`.

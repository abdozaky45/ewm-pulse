---
name: ewm-adapter
description: Read a new kind of record, or a new field, from SAP EWM end to end - research, domain type, port method, mapper with fixture, mock endpoint and tests. Use for every change to what apps/api reads from SAP or to what apps/sap-mock answers.
---

# New EWM entity

The example to follow is warehouse tasks. Paths start at `apps/api/src/ewm/`, unless they start with
`apps/` or `docs/`.

For a new field on an existing entity, do steps 1, 2, 4, 5 and 6.

This skill ends at the port. To keep what it returns in the database, go on with the `sync-entity` skill.

## 1. Research, without guessing

Read `docs/sap/ewm-primer.md`. Then find out, from SAP's own documentation or the API's `$metadata`:

- the name of the API, its service path and OData version. The client speaks only V4
- the entity set, its key, and the name and type of every field you need
- what each code means, and what an empty value looks like (`''`, `'0'` or `null`)
- whether it has a time of last change, and which changes that misses: of an item, of the stock, or a
  confirmation
- which fields a complete answer has

Add it to the tables in the primer, with its source. What you can't prove goes under "Not verified". Don't
copy SAP's texts or code.

## 2. Domain type

`domain/<name>.ts`, as in `domain/warehouse-task.ts`.

- Use our words, not SAP's: `plannedQuantity`, not `TargetQuantityInBaseUnit`.
- SAP's identifiers end in `Code`, `Number` or `Key`, never in `Id`. Those are UUIDs of our own.
- What can be missing is `null`. Points in time are `Date`; calendar days are strings such as `2026-03-31`.
- Leave out the names of people.
- A status is a union of strings with an `unknown` member.

Export the type from `index.ts` when another feature needs it.

## 3. Port

Add a `list…` method to `ports/sap-ewm.port.ts` that returns `Pages<T>`.

- Take a `ChangedSinceQuery` only if SAP can filter by time of change. Otherwise take a `WarehouseQuery`.
- Add a row to the table above the class.
- The port is read-only. Nothing in this project writes to SAP.

## 4. Mapper and fixture

1. Write an invented record in `__tests__/fixtures/`, with every field that SAP documents, and name the
   page in the README there. Never copy SAP's sample values, nor data from a real system.
2. Write `adapters/mappers/<name>.mapper.ts` with two exports:
   - a zod schema with SAP's names, listing only the fields we use. The adapter asks SAP for exactly these
   - a pure function from that record to the domain type
3. Use the helpers in `sap-values.ts` for empty values. Put codes in a table in `sap-codes.ts`, and mark
   those that are only assumed.
4. In `__tests__/mappers.spec.ts`, compare the whole mapped record with `toEqual`.

## 5. Adapter

1. Add the entity set to `adapters/sap-resources.ts`.
2. Implement the port method in `adapters/odata-ewm.adapter.ts` with `this.read(...)`. `orderBy` must be the
   full key, or pages can overlap.
3. If changes are found in more than one place, combine the queries in a reader of its own.
   `changed-work.reader.ts` also asks for finished work, and `delivery-order.reader.ts` for changed items.

Build filters only with `eq`, `since`, `and` and `or` from `adapters/odata/odata-query.ts`; they quote
values. Paging, retries, timeouts, errors and the limit of two requests at a time are the job of
`odata-client.ts`, so don't handle them again.

Implement the method in `apps/api/test/support/in-memory-ewm.adapter.ts` too.

## 6. Mock

In `apps/sap-mock`, which runs without a build, so imports end in `.ts`:

1. Derive the data from what `src/simulation` has already, so that it agrees with the rest. If it needs
   something new, generate it per day from `randomFor(seed, …)`, and never from the current time.
2. Add an `EntitySet` in `src/services/`, with SAP's field names and types, and list a new service in
   `src/services/index.ts`.
3. Use only codes that are verified.

## 7. Contract tests

- `__tests__/sap-mock.contract.spec.ts`: add the record to `SAMPLES`. It proves that the mock has SAP's
  fields and types, and not only what our mapper expects.
- `__tests__/odata-ewm.adapter.contract.spec.ts`: read every record once, read only changes, and add the
  method to the comparison with the in-memory adapter.
- `__tests__/probe-entity-set.ts`: add the entity set, so that the sandbox test tries its query options. Add
  the method to the list in `__tests__/sap-ewm.sandbox.ts`.

## Done when

- `pnpm check` passes.
- With a key in `.env`, `pnpm test:sandbox` reports no wrong expectation, and the primer says what the
  sandbox answered. Without a key, the primer still says "unverified".

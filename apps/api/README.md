# apps/api

The backend: NestJS 11 on Fastify, with Prisma, PostgreSQL, Redis and BullMQ.

It will read warehouse data from SAP EWM through a port, store it, compute KPIs and serve them to
the web app over REST. Nothing is here yet; the skeleton arrives in Phase 2.

See [docs/architecture.md](../../docs/architecture.md) for the feature layout and layering rules.

-- The status page asks for the latest run of each status, for every entity and warehouse.
DROP INDEX "sync_runs_entity_warehouse_code_started_at_idx";
CREATE INDEX "sync_runs_entity_warehouse_code_status_started_at_idx" ON "sync_runs"("entity", "warehouse_code", "status", "started_at" DESC);

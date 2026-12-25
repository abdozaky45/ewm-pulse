-- CreateIndex
CREATE INDEX "warehouse_tasks_warehouse_code_canceled_at_idx" ON "warehouse_tasks"("warehouse_code", "canceled_at");

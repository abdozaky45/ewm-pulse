-- The new required columns of sync_runs need no default: nothing has written to that table yet.

-- CreateEnum
CREATE TYPE "delivery_direction" AS ENUM ('inbound', 'outbound');

-- CreateEnum
CREATE TYPE "progress_status" AS ENUM ('not_relevant', 'not_started', 'partial', 'completed', 'unknown');

-- CreateEnum
CREATE TYPE "sync_entity" AS ENUM ('warehouses', 'storage_types', 'storage_bins', 'warehouse_orders', 'warehouse_tasks', 'physical_stock', 'delivery_orders');

-- CreateEnum
CREATE TYPE "sync_mode" AS ENUM ('full', 'delta');

-- CreateEnum
CREATE TYPE "warehouse_order_status" AS ENUM ('open', 'in_process', 'confirmed', 'canceled', 'unknown');

-- CreateEnum
CREATE TYPE "warehouse_task_type" AS ENUM ('putaway', 'picking', 'internal_movement', 'physical_inventory', 'posting_change', 'unknown');

-- CreateEnum
CREATE TYPE "warehouse_task_status" AS ENUM ('open', 'waiting', 'confirmed', 'canceled', 'unknown');

-- AlterTable
ALTER TABLE "sync_runs" ADD COLUMN     "deleted_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "duration_ms" INTEGER,
ADD COLUMN     "entity" "sync_entity" NOT NULL,
ADD COLUMN     "mode" "sync_mode" NOT NULL,
ADD COLUMN     "warehouse_code" VARCHAR(4);

-- CreateTable
CREATE TABLE "delivery_order_items" (
    "id" UUID NOT NULL,
    "delivery_order_id" UUID NOT NULL,
    "item_number" VARCHAR(10) NOT NULL,
    "product_code" VARCHAR(40) NOT NULL,
    "batch_code" VARCHAR(10),
    "quantity" DECIMAL(31,14) NOT NULL,
    "unit" VARCHAR(3) NOT NULL,
    "handling_status" "progress_status" NOT NULL,
    "posting_status" "progress_status" NOT NULL,
    "completion_status" "progress_status" NOT NULL,
    "posted_at" TIMESTAMPTZ(3),

    CONSTRAINT "delivery_order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delivery_orders" (
    "id" UUID NOT NULL,
    "warehouse_code" VARCHAR(4) NOT NULL,
    "direction" "delivery_direction" NOT NULL,
    "delivery_number" VARCHAR(35) NOT NULL,
    "document_type_code" VARCHAR(4) NOT NULL,
    "partner_code" VARCHAR(10),
    "partner_name" VARCHAR(40),
    "planned_at" TIMESTAMPTZ(3),
    "completion_status" "progress_status" NOT NULL,
    "changed_at" TIMESTAMPTZ(3) NOT NULL,
    "content_hash" CHAR(64) NOT NULL,
    "first_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "delivery_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "physical_stock" (
    "id" UUID NOT NULL,
    "warehouse_code" VARCHAR(4) NOT NULL,
    "stock_key" VARCHAR(73) NOT NULL,
    "product_code" VARCHAR(40) NOT NULL,
    "batch_code" VARCHAR(10),
    "stock_type_code" VARCHAR(2) NOT NULL,
    "quantity" DECIMAL(31,14) NOT NULL,
    "unit" VARCHAR(3) NOT NULL,
    "storage_type_code" VARCHAR(4),
    "storage_section_code" VARCHAR(4),
    "bin_code" VARCHAR(18),
    "handling_unit_code" VARCHAR(20),
    "is_blocked_for_inventory" BOOLEAN NOT NULL,
    "received_at" TIMESTAMPTZ(3),
    "expires_on" DATE,
    "content_hash" CHAR(64) NOT NULL,
    "first_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "physical_stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_snapshots" (
    "id" BIGSERIAL NOT NULL,
    "warehouse_code" VARCHAR(4) NOT NULL,
    "taken_at" TIMESTAMPTZ(3) NOT NULL,
    "product_code" VARCHAR(40) NOT NULL,
    "batch_code" VARCHAR(10),
    "stock_type_code" VARCHAR(2) NOT NULL,
    "quantity" DECIMAL(31,14) NOT NULL,
    "unit" VARCHAR(3) NOT NULL,
    "storage_type_code" VARCHAR(4),
    "bin_code" VARCHAR(18),

    CONSTRAINT "stock_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "storage_bins" (
    "id" UUID NOT NULL,
    "warehouse_code" VARCHAR(4) NOT NULL,
    "bin_code" VARCHAR(18) NOT NULL,
    "storage_type_code" VARCHAR(4) NOT NULL,
    "storage_section_code" VARCHAR(4),
    "is_empty" BOOLEAN NOT NULL,
    "is_full" BOOLEAN NOT NULL,
    "is_blocked_for_putaway" BOOLEAN NOT NULL,
    "is_blocked_for_removal" BOOLEAN NOT NULL,
    "is_blocked_for_inventory" BOOLEAN NOT NULL,
    "weight_unit" VARCHAR(3),
    "used_weight" DECIMAL(15,3) NOT NULL,
    "max_weight" DECIMAL(15,3),
    "last_movement_at" TIMESTAMPTZ(3),
    "changed_at" TIMESTAMPTZ(3),
    "content_hash" CHAR(64) NOT NULL,
    "first_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "storage_bins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "storage_types" (
    "id" UUID NOT NULL,
    "warehouse_code" VARCHAR(4) NOT NULL,
    "storage_type_code" VARCHAR(4) NOT NULL,
    "content_hash" CHAR(64) NOT NULL,
    "first_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "storage_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_watermarks" (
    "id" UUID NOT NULL,
    "adapter" VARCHAR(50) NOT NULL,
    "entity" "sync_entity" NOT NULL,
    "warehouse_code" VARCHAR(4) NOT NULL,
    "high_water_mark" TIMESTAMPTZ(3) NOT NULL,
    "last_full_sync_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sync_watermarks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_orders" (
    "id" UUID NOT NULL,
    "warehouse_code" VARCHAR(4) NOT NULL,
    "order_number" VARCHAR(10) NOT NULL,
    "status" "warehouse_order_status" NOT NULL,
    "activity_area_code" VARCHAR(4),
    "queue_code" VARCHAR(10),
    "resource_code" VARCHAR(18),
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "started_at" TIMESTAMPTZ(3),
    "confirmed_at" TIMESTAMPTZ(3),
    "canceled_at" TIMESTAMPTZ(3),
    "latest_start_at" TIMESTAMPTZ(3),
    "changed_at" TIMESTAMPTZ(3) NOT NULL,
    "content_hash" CHAR(64) NOT NULL,
    "first_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "warehouse_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_tasks" (
    "id" UUID NOT NULL,
    "warehouse_code" VARCHAR(4) NOT NULL,
    "task_number" VARCHAR(12) NOT NULL,
    "order_number" VARCHAR(10),
    "type" "warehouse_task_type" NOT NULL,
    "status" "warehouse_task_status" NOT NULL,
    "product_code" VARCHAR(40),
    "batch_code" VARCHAR(10),
    "unit" VARCHAR(3),
    "planned_quantity" DECIMAL(31,14) NOT NULL,
    "actual_quantity" DECIMAL(31,14) NOT NULL,
    "difference_quantity" DECIMAL(31,14) NOT NULL,
    "source_storage_type_code" VARCHAR(4),
    "source_bin_code" VARCHAR(18),
    "destination_storage_type_code" VARCHAR(4),
    "destination_bin_code" VARCHAR(18),
    "activity_area_code" VARCHAR(4),
    "queue_code" VARCHAR(10),
    "resource_code" VARCHAR(18),
    "delivery_number" VARCHAR(35),
    "delivery_item_number" VARCHAR(10),
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "confirmed_at" TIMESTAMPTZ(3),
    "canceled_at" TIMESTAMPTZ(3),
    "changed_at" TIMESTAMPTZ(3) NOT NULL,
    "content_hash" CHAR(64) NOT NULL,
    "first_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "warehouse_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouses" (
    "id" UUID NOT NULL,
    "warehouse_code" VARCHAR(4) NOT NULL,
    "content_hash" CHAR(64) NOT NULL,
    "first_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "warehouses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "delivery_order_items_delivery_order_id_item_number_key" ON "delivery_order_items"("delivery_order_id", "item_number");

-- CreateIndex
CREATE INDEX "delivery_orders_warehouse_code_direction_completion_status_idx" ON "delivery_orders"("warehouse_code", "direction", "completion_status");

-- CreateIndex
CREATE INDEX "delivery_orders_warehouse_code_direction_planned_at_idx" ON "delivery_orders"("warehouse_code", "direction", "planned_at");

-- CreateIndex
CREATE INDEX "delivery_orders_warehouse_code_changed_at_idx" ON "delivery_orders"("warehouse_code", "changed_at");

-- CreateIndex
CREATE UNIQUE INDEX "delivery_orders_warehouse_code_direction_delivery_number_key" ON "delivery_orders"("warehouse_code", "direction", "delivery_number");

-- CreateIndex
CREATE INDEX "physical_stock_warehouse_code_storage_type_code_idx" ON "physical_stock"("warehouse_code", "storage_type_code");

-- CreateIndex
CREATE INDEX "physical_stock_warehouse_code_product_code_idx" ON "physical_stock"("warehouse_code", "product_code");

-- CreateIndex
CREATE UNIQUE INDEX "physical_stock_warehouse_code_stock_key_key" ON "physical_stock"("warehouse_code", "stock_key");

-- CreateIndex
CREATE INDEX "stock_snapshots_warehouse_code_taken_at_idx" ON "stock_snapshots"("warehouse_code", "taken_at");

-- CreateIndex
CREATE INDEX "storage_bins_warehouse_code_storage_type_code_idx" ON "storage_bins"("warehouse_code", "storage_type_code");

-- CreateIndex
CREATE UNIQUE INDEX "storage_bins_warehouse_code_bin_code_key" ON "storage_bins"("warehouse_code", "bin_code");

-- CreateIndex
CREATE UNIQUE INDEX "storage_types_warehouse_code_storage_type_code_key" ON "storage_types"("warehouse_code", "storage_type_code");

-- CreateIndex
CREATE UNIQUE INDEX "sync_watermarks_entity_warehouse_code_key" ON "sync_watermarks"("entity", "warehouse_code");

-- CreateIndex
CREATE INDEX "warehouse_orders_warehouse_code_status_idx" ON "warehouse_orders"("warehouse_code", "status");

-- CreateIndex
CREATE INDEX "warehouse_orders_warehouse_code_confirmed_at_idx" ON "warehouse_orders"("warehouse_code", "confirmed_at");

-- CreateIndex
CREATE INDEX "warehouse_orders_warehouse_code_changed_at_idx" ON "warehouse_orders"("warehouse_code", "changed_at");

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_orders_warehouse_code_order_number_key" ON "warehouse_orders"("warehouse_code", "order_number");

-- CreateIndex
CREATE INDEX "warehouse_tasks_warehouse_code_status_type_idx" ON "warehouse_tasks"("warehouse_code", "status", "type");

-- CreateIndex
CREATE INDEX "warehouse_tasks_warehouse_code_confirmed_at_idx" ON "warehouse_tasks"("warehouse_code", "confirmed_at");

-- CreateIndex
CREATE INDEX "warehouse_tasks_warehouse_code_changed_at_idx" ON "warehouse_tasks"("warehouse_code", "changed_at");

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_tasks_warehouse_code_task_number_key" ON "warehouse_tasks"("warehouse_code", "task_number");

-- CreateIndex
CREATE UNIQUE INDEX "warehouses_warehouse_code_key" ON "warehouses"("warehouse_code");

-- CreateIndex
CREATE INDEX "sync_runs_entity_warehouse_code_started_at_idx" ON "sync_runs"("entity", "warehouse_code", "started_at" DESC);

-- CreateIndex
CREATE INDEX "sync_runs_started_at_idx" ON "sync_runs"("started_at" DESC);

-- AddForeignKey
ALTER TABLE "delivery_order_items" ADD CONSTRAINT "delivery_order_items_delivery_order_id_fkey" FOREIGN KEY ("delivery_order_id") REFERENCES "delivery_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

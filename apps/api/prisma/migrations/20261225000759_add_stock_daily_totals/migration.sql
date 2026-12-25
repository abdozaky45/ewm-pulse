-- CreateTable
CREATE TABLE "stock_daily_totals" (
    "warehouse_code" VARCHAR(4) NOT NULL,
    "day" DATE NOT NULL,
    "storage_type_code" VARCHAR(4) NOT NULL,
    "product_code" VARCHAR(40) NOT NULL,
    "unit" VARCHAR(3) NOT NULL,
    "quantity" DECIMAL(31,14) NOT NULL,
    "bin_count" INTEGER NOT NULL,

    CONSTRAINT "stock_daily_totals_pkey" PRIMARY KEY ("warehouse_code","day","storage_type_code","product_code","unit")
);

CREATE TYPE "public"."stock_item_category" AS ENUM('egg_tray', 'feed', 'packaging', 'other');--> statement-breakpoint
CREATE TYPE "public"."stock_movement_source" AS ENUM('initial', 'purchase', 'sale', 'production', 'adjustment');--> statement-breakpoint
ALTER TABLE "egg_sales" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "egg_stock_adjustments" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "feed_bags" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "egg_sales" CASCADE;--> statement-breakpoint
DROP TABLE "egg_stock_adjustments" CASCADE;--> statement-breakpoint
DROP TABLE "feed_bags" CASCADE;--> statement-breakpoint
ALTER TABLE "sales" DROP CONSTRAINT "sales_warehouse_id_warehouses_id_fk";
--> statement-breakpoint
ALTER TABLE "egg_production" DROP COLUMN "empty_trays_used";--> statement-breakpoint
ALTER TABLE "egg_production" DROP COLUMN "feed_used";--> statement-breakpoint
ALTER TABLE "sales" DROP COLUMN "warehouse_id";
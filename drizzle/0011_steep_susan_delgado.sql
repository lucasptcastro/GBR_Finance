-- Produção deixa de ser por galpão. Os registros existentes eram dados de teste
-- (datas repetidas por galpão quebrariam o índice único por data).
DELETE FROM "egg_production";--> statement-breakpoint
ALTER TABLE "dead_birds_by_batch" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "dead_birds_by_batch" CASCADE;--> statement-breakpoint
ALTER TABLE "egg_production" DROP CONSTRAINT "egg_production_warehouse_id_warehouses_id_fk";
--> statement-breakpoint
DROP INDEX "egg_production_date_warehouse_unique";--> statement-breakpoint
CREATE UNIQUE INDEX "egg_production_date_unique" ON "egg_production" USING btree ("date");--> statement-breakpoint
ALTER TABLE "egg_production" DROP COLUMN "warehouse_id";
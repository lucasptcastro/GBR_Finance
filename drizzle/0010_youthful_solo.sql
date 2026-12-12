CREATE TABLE "dead_birds_by_batch" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"date" date NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"bird_batch_id" uuid NOT NULL,
	"quantity" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "dead_birds_by_batch" ADD CONSTRAINT "dead_birds_by_batch_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dead_birds_by_batch" ADD CONSTRAINT "dead_birds_by_batch_bird_batch_id_bird_batches_id_fk" FOREIGN KEY ("bird_batch_id") REFERENCES "public"."bird_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "dead_birds_by_batch_date_batch_unique" ON "dead_birds_by_batch" USING btree ("date","bird_batch_id");
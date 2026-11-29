CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE TABLE "food" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"name_search" text NOT NULL,
	"source" text NOT NULL,
	"source_code" text NOT NULL,
	"kcal_100g" numeric(7, 2) NOT NULL,
	"protein_100g" numeric(6, 2) NOT NULL,
	"carb_100g" numeric(6, 2) NOT NULL,
	"fat_100g" numeric(6, 2) NOT NULL,
	"group" text NOT NULL,
	"protein_source" boolean NOT NULL,
	"is_common" boolean DEFAULT false NOT NULL,
	"is_curated" boolean DEFAULT false NOT NULL,
	"max_per_meal_g" numeric(6, 1)
);
--> statement-breakpoint
CREATE TABLE "household_measure" (
	"id" text PRIMARY KEY NOT NULL,
	"food_id" text NOT NULL,
	"label_one" text NOT NULL,
	"label_many" text NOT NULL,
	"phrase_one" text,
	"phrase_many" text,
	"grams" numeric(7, 2) NOT NULL,
	"sort" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meal_item" (
	"id" text PRIMARY KEY NOT NULL,
	"meal_template_id" text NOT NULL,
	"food_id" text NOT NULL,
	"measure_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"position" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meal_log" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"date" date NOT NULL,
	"meal" text NOT NULL,
	"status" text NOT NULL,
	"items_override" jsonb
);
--> statement-breakpoint
CREATE TABLE "meal_template" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"meal" text NOT NULL,
	"version" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "household_measure" ADD CONSTRAINT "household_measure_food_id_food_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."food"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_item" ADD CONSTRAINT "meal_item_meal_template_id_meal_template_id_fk" FOREIGN KEY ("meal_template_id") REFERENCES "public"."meal_template"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_item" ADD CONSTRAINT "meal_item_food_id_food_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."food"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_item" ADD CONSTRAINT "meal_item_measure_id_household_measure_id_fk" FOREIGN KEY ("measure_id") REFERENCES "public"."household_measure"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_log" ADD CONSTRAINT "meal_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_template" ADD CONSTRAINT "meal_template_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "food_slug_idx" ON "food" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "food_group_idx" ON "food" USING btree ("group");--> statement-breakpoint
CREATE UNIQUE INDEX "household_measure_food_sort_idx" ON "household_measure" USING btree ("food_id","sort");--> statement-breakpoint
CREATE INDEX "meal_item_template_idx" ON "meal_item" USING btree ("meal_template_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "meal_log_user_date_meal_idx" ON "meal_log" USING btree ("user_id","date","meal");--> statement-breakpoint
CREATE UNIQUE INDEX "meal_template_user_meal_version_idx" ON "meal_template" USING btree ("user_id","meal","version");
--> statement-breakpoint
CREATE INDEX "food_name_search_trgm_idx" ON "food" USING gin ("name_search" gin_trgm_ops);

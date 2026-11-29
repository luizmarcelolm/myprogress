CREATE TABLE "exercise" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"source_id" text NOT NULL,
	"name_pt" text NOT NULL,
	"instructions_pt" text[] NOT NULL,
	"image_paths" text[] NOT NULL,
	"primary_muscle" text NOT NULL,
	"secondary_muscles" text[] NOT NULL,
	"equipment" text NOT NULL,
	"is_compound" boolean NOT NULL,
	"knee_load" text NOT NULL,
	"shoulder_load" text NOT NULL,
	"rest_seconds" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exercise_substitute" (
	"exercise_id" text NOT NULL,
	"substitute_id" text NOT NULL,
	"priority" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plan_day" (
	"id" text PRIMARY KEY NOT NULL,
	"plan_id" text NOT NULL,
	"order" integer NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plan_exercise" (
	"id" text PRIMARY KEY NOT NULL,
	"plan_day_id" text NOT NULL,
	"exercise_id" text NOT NULL,
	"order" integer NOT NULL,
	"sets" integer NOT NULL,
	"rep_min" integer NOT NULL,
	"rep_max" integer NOT NULL,
	"substitute_for_id" text
);
--> statement-breakpoint
CREATE TABLE "training_plan" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"split" text NOT NULL,
	"start_date" date NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_equipment" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"equipment" text NOT NULL,
	"available" boolean NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "setup_completed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "exercise_substitute" ADD CONSTRAINT "exercise_substitute_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_substitute" ADD CONSTRAINT "exercise_substitute_substitute_id_exercise_id_fk" FOREIGN KEY ("substitute_id") REFERENCES "public"."exercise"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_day" ADD CONSTRAINT "plan_day_plan_id_training_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."training_plan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_exercise" ADD CONSTRAINT "plan_exercise_plan_day_id_plan_day_id_fk" FOREIGN KEY ("plan_day_id") REFERENCES "public"."plan_day"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_exercise" ADD CONSTRAINT "plan_exercise_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_exercise" ADD CONSTRAINT "plan_exercise_substitute_for_id_exercise_id_fk" FOREIGN KEY ("substitute_for_id") REFERENCES "public"."exercise"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_plan" ADD CONSTRAINT "training_plan_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_equipment" ADD CONSTRAINT "user_equipment_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "exercise_slug_idx" ON "exercise" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "exercise_substitute_priority_idx" ON "exercise_substitute" USING btree ("exercise_id","priority");--> statement-breakpoint
CREATE UNIQUE INDEX "plan_day_plan_order_idx" ON "plan_day" USING btree ("plan_id","order");--> statement-breakpoint
CREATE UNIQUE INDEX "plan_exercise_day_order_idx" ON "plan_exercise" USING btree ("plan_day_id","order");--> statement-breakpoint
CREATE INDEX "plan_exercise_exercise_idx" ON "plan_exercise" USING btree ("exercise_id");--> statement-breakpoint
CREATE INDEX "training_plan_user_id_idx" ON "training_plan" USING btree ("user_id","active");--> statement-breakpoint
CREATE UNIQUE INDEX "user_equipment_user_equipment_idx" ON "user_equipment" USING btree ("user_id","equipment");
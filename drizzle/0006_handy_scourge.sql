CREATE TABLE "nutrition_target" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"valid_from" date NOT NULL,
	"kcal" integer NOT NULL,
	"protein_g" integer NOT NULL,
	"fat_g" integer NOT NULL,
	"carb_g" integer NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weekly_report" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"week_start" date NOT NULL,
	"weigh_ins" integer NOT NULL,
	"avg_weight" numeric(5, 2),
	"weight_change_pct" numeric(6, 3),
	"waist_change_cm" numeric(5, 1),
	"strength_trend" jsonb NOT NULL,
	"adherence_meals" integer NOT NULL,
	"adherence_workouts" integer NOT NULL,
	"adjustment_kcal" integer NOT NULL,
	"rule" text NOT NULL,
	"adjustment_status" text NOT NULL,
	"goal_suggestion" text,
	"goal_suggestion_status" text NOT NULL,
	"lines" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nutrition_target" ADD CONSTRAINT "nutrition_target_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_report" ADD CONSTRAINT "weekly_report_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "nutrition_target_user_valid_idx" ON "nutrition_target" USING btree ("user_id","valid_from");--> statement-breakpoint
CREATE UNIQUE INDEX "weekly_report_user_week_idx" ON "weekly_report" USING btree ("user_id","week_start");
CREATE TABLE "set_log" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"plan_exercise_id" text NOT NULL,
	"exercise_id" text NOT NULL,
	"set_number" integer NOT NULL,
	"weight_kg" numeric(6, 2) NOT NULL,
	"reps" integer NOT NULL,
	"effort" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workout_session" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"plan_day_id" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"duration_s" integer
);
--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "plate_weight_kg" numeric(5, 2);--> statement-breakpoint
ALTER TABLE "set_log" ADD CONSTRAINT "set_log_session_id_workout_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."workout_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "set_log" ADD CONSTRAINT "set_log_plan_exercise_id_plan_exercise_id_fk" FOREIGN KEY ("plan_exercise_id") REFERENCES "public"."plan_exercise"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "set_log" ADD CONSTRAINT "set_log_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session" ADD CONSTRAINT "workout_session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session" ADD CONSTRAINT "workout_session_plan_day_id_plan_day_id_fk" FOREIGN KEY ("plan_day_id") REFERENCES "public"."plan_day"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "set_log_session_idx" ON "set_log" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "set_log_exercise_idx" ON "set_log" USING btree ("exercise_id");--> statement-breakpoint
CREATE UNIQUE INDEX "set_log_slot_set_idx" ON "set_log" USING btree ("session_id","plan_exercise_id","set_number");--> statement-breakpoint
CREATE INDEX "workout_session_user_started_idx" ON "workout_session" USING btree ("user_id","started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "workout_session_one_open_idx" ON "workout_session" USING btree ("user_id") WHERE finished_at is null;
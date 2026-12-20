ALTER TABLE "profile" ADD COLUMN "training_weekdays" integer[];--> statement-breakpoint
-- Profiles saved before the days could be chosen: default days starting on Monday (lib/training/weekdays.ts).
UPDATE "profile" SET "training_weekdays" = CASE "training_days"
  WHEN 2 THEN ARRAY[1,4]
  WHEN 3 THEN ARRAY[1,3,5]
  WHEN 4 THEN ARRAY[1,2,4,5]
  WHEN 6 THEN ARRAY[1,2,3,4,5,6]
  ELSE ARRAY[1,2,3,4,5]
END;--> statement-breakpoint
ALTER TABLE "profile" ALTER COLUMN "training_weekdays" SET NOT NULL;

-- "Alterei" no longer marks a meal as eaten: status "changed" now means "foods changed, not eaten yet".
-- Meals saved with "changed" before this were eaten with other foods, so they become "done" (items_override stays).
UPDATE "meal_log" SET "status" = 'done' WHERE "status" = 'changed';

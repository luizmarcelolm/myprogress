import { z } from "zod";
import { MEALS } from "@/lib/nutrition/foods";

export const MAX_ITEMS_PER_MEAL = 12;
export const MAX_QUANTITY = 50;

export const menuItemSchema = z.object({
  foodId: z.string().min(1).max(64),
  measureId: z.string().min(1).max(64),
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
});

const itemsSchema = z
  .array(menuItemSchema)
  .max(MAX_ITEMS_PER_MEAL, `No máximo ${MAX_ITEMS_PER_MEAL} alimentos por refeição.`);

export const menuSchema = z.object({
  breakfast: itemsSchema,
  lunch: itemsSchema,
  snack: itemsSchema,
  dinner: itemsSchema,
});

export const mealKeySchema = z.enum(MEALS);

export const searchSchema = z.object({
  query: z.string().trim().min(2).max(40),
  group: z.enum(["protein", "carb", "fruit", "dairy"]).optional(),
});

import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ---- Better Auth tables (names and columns follow the library) ----

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role", { enum: ["admin", "user"] })
    .notNull()
    .default("user"),
  status: text("status", { enum: ["active", "blocked"] })
    .notNull()
    .default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

// Fingerprint unlock (passkeys, WebAuthn): one row per phone the person registered. The phone keeps
// the private key and checks the fingerprint; only the public key lives here. Column names follow
// the @better-auth/passkey plugin.
export const passkey = pgTable(
  "passkey",
  {
    id: text("id").primaryKey(),
    name: text("name"),
    publicKey: text("public_key").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    credentialID: text("credential_id").notNull(),
    counter: integer("counter").notNull(),
    deviceType: text("device_type").notNull(),
    backedUp: boolean("backed_up").notNull(),
    transports: text("transports"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    aaguid: text("aaguid"),
  },
  (t) => [
    index("passkey_user_id_idx").on(t.userId),
    uniqueIndex("passkey_credential_id_idx").on(t.credentialID),
  ],
);

// Login attempt limiter (Better Auth "database" storage; also used by the invite signup).
export const rateLimit = pgTable(
  "rate_limit",
  {
    id: text("id").primaryKey(),
    key: text("key").notNull(),
    count: integer("count").notNull(),
    lastRequest: bigint("last_request", { mode: "number" }).notNull(),
  },
  (t) => [uniqueIndex("rate_limit_key_idx").on(t.key)],
);

// ---- App tables ----

export const invite = pgTable(
  "invite",
  {
    id: text("id").primaryKey(),
    tokenHash: text("token_hash").notNull(),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    usedBy: text("used_by").references(() => user.id, { onDelete: "set null" }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("invite_token_hash_idx").on(t.tokenHash),
    index("invite_created_by_idx").on(t.createdBy),
  ],
);

// ---- Personal data (every row belongs to one user_id) ----

export const profile = pgTable(
  "profile",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sex: text("sex", { enum: ["male", "female"] }).notNull(),
    birthDate: date("birth_date", { mode: "string" }).notNull(),
    heightCm: numeric("height_cm", { precision: 4, scale: 1, mode: "number" }).notNull(),
    activityFactor: numeric("activity_factor", {
      precision: 4,
      scale: 3,
      mode: "number",
    }).notNull(),
    goal: text("goal", { enum: ["recomposition", "muscle_gain"] }).notNull(),
    /** How many training days per week: always the size of `trainingWeekdays`. */
    trainingDays: integer("training_days").notNull(),
    /** Training weekdays, 1 = Monday ... 7 = Sunday. The other days are rest days. */
    trainingWeekdays: integer("training_weekdays").array().notNull(),
    minutesPerSession: integer("minutes_per_session").notNull(),
    /** Weight of one plate of the gym machines; the load step for machines and cables. Asked once. */
    plateWeightKg: numeric("plate_weight_kg", { precision: 5, scale: 2, mode: "number" }),
    /** Set when the first-time setup (steps 1 to 5 and the summary) is finished. */
    setupCompletedAt: timestamp("setup_completed_at", { withTimezone: true }),
    /** Month ("YYYY-MM") for which the person asked not to be reminded of the progress photo. */
    photoPromptMutedMonth: text("photo_prompt_muted_month"),
    restrictions: text("restrictions", { enum: ["knee", "shoulder", "lower_back"] })
      .array()
      .notNull()
      .default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("profile_user_id_idx").on(t.userId)],
);

export const bodyMeasurement = pgTable(
  "body_measurement",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    weightKg: numeric("weight_kg", { precision: 5, scale: 2, mode: "number" }).notNull(),
    waistCm: numeric("waist_cm", { precision: 5, scale: 1, mode: "number" }),
  },
  (t) => [uniqueIndex("body_measurement_user_date_idx").on(t.userId, t.date)],
);

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/** One progress photo per user per calendar month (month = "YYYY-MM"). The bytes stay in the database. */
export const progressPhoto = pgTable(
  "progress_photo",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    month: text("month").notNull(),
    takenOn: date("taken_on", { mode: "string" }).notNull(),
    mime: text("mime").notNull(),
    data: bytea("data").notNull(),
  },
  (t) => [uniqueIndex("progress_photo_user_month_idx").on(t.userId, t.month)],
);

// ---- Exercise catalog (shared, no user_id). Source of truth: lib/training/catalog ----

const loadEnum = ["low", "medium", "high"] as const;

export const exercise = pgTable(
  "exercise",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    sourceId: text("source_id").notNull(),
    namePt: text("name_pt").notNull(),
    instructionsPt: text("instructions_pt").array().notNull(),
    imagePaths: text("image_paths").array().notNull(),
    primaryMuscle: text("primary_muscle").notNull(),
    secondaryMuscles: text("secondary_muscles").array().notNull(),
    equipment: text("equipment").notNull(),
    isCompound: boolean("is_compound").notNull(),
    kneeLoad: text("knee_load", { enum: loadEnum }).notNull(),
    shoulderLoad: text("shoulder_load", { enum: loadEnum }).notNull(),
    restSeconds: integer("rest_seconds").notNull(),
  },
  (t) => [uniqueIndex("exercise_slug_idx").on(t.slug)],
);

export const exerciseSubstitute = pgTable(
  "exercise_substitute",
  {
    exerciseId: text("exercise_id")
      .notNull()
      .references(() => exercise.id, { onDelete: "cascade" }),
    substituteId: text("substitute_id")
      .notNull()
      .references(() => exercise.id, { onDelete: "cascade" }),
    priority: integer("priority").notNull(),
  },
  (t) => [uniqueIndex("exercise_substitute_priority_idx").on(t.exerciseId, t.priority)],
);

// ---- Training plan (personal) ----

export const userEquipment = pgTable(
  "user_equipment",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    equipment: text("equipment").notNull(),
    available: boolean("available").notNull(),
  },
  (t) => [uniqueIndex("user_equipment_user_equipment_idx").on(t.userId, t.equipment)],
);

export const trainingPlan = pgTable(
  "training_plan",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    split: text("split", {
      enum: ["full_body", "upper_lower", "upper_lower_push_pull_legs", "push_pull_legs"],
    }).notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    active: boolean("active").notNull().default(true),
  },
  (t) => [index("training_plan_user_id_idx").on(t.userId, t.active)],
);

export const planDay = pgTable(
  "plan_day",
  {
    id: text("id").primaryKey(),
    planId: text("plan_id")
      .notNull()
      .references(() => trainingPlan.id, { onDelete: "cascade" }),
    order: integer("order").notNull(),
    name: text("name").notNull(),
  },
  (t) => [uniqueIndex("plan_day_plan_order_idx").on(t.planId, t.order)],
);

export const planExercise = pgTable(
  "plan_exercise",
  {
    id: text("id").primaryKey(),
    planDayId: text("plan_day_id")
      .notNull()
      .references(() => planDay.id, { onDelete: "cascade" }),
    exerciseId: text("exercise_id")
      .notNull()
      .references(() => exercise.id),
    order: integer("order").notNull(),
    sets: integer("sets").notNull(),
    repMin: integer("rep_min").notNull(),
    repMax: integer("rep_max").notNull(),
    /** The template exercise this one replaced (missing equipment or joint restriction). */
    substituteForId: text("substitute_for_id").references(() => exercise.id),
  },
  (t) => [
    uniqueIndex("plan_exercise_day_order_idx").on(t.planDayId, t.order),
    index("plan_exercise_exercise_idx").on(t.exerciseId),
  ],
);

// ---- Workouts (personal) ----

export const workoutSession = pgTable(
  "workout_session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    planDayId: text("plan_day_id")
      .notNull()
      .references(() => planDay.id),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    durationS: integer("duration_s"),
    /** Optional cardio done after this workout (treadmill or bike, 15 min). */
    cardioKind: text("cardio_kind", { enum: ["treadmill", "bike"] }),
  },
  (t) => [
    index("workout_session_user_started_idx").on(t.userId, t.startedAt),
    // At most one unfinished workout per person: an interrupted one is resumed, never duplicated.
    uniqueIndex("workout_session_one_open_idx")
      .on(t.userId)
      .where(sql`finished_at is null`),
  ],
);

export const setLog = pgTable(
  "set_log",
  {
    /** Generated on the phone, so a set sent twice (bad connection) is stored once. */
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => workoutSession.id, { onDelete: "cascade" }),
    planExerciseId: text("plan_exercise_id")
      .notNull()
      .references(() => planExercise.id, { onDelete: "cascade" }),
    /** The exercise actually done (can differ from the plan after "Trocar"). */
    exerciseId: text("exercise_id")
      .notNull()
      .references(() => exercise.id),
    setNumber: integer("set_number").notNull(),
    weightKg: numeric("weight_kg", { precision: 6, scale: 2, mode: "number" }).notNull(),
    reps: integer("reps").notNull(),
    effort: text("effort", { enum: ["easy", "on_point", "hard"] }).notNull(),
  },
  (t) => [
    index("set_log_session_idx").on(t.sessionId),
    index("set_log_exercise_idx").on(t.exerciseId),
    uniqueIndex("set_log_slot_set_idx").on(t.sessionId, t.planExerciseId, t.setNumber),
  ],
);

// ---- Foods and menus (docs/escopo.md 5 and 7) ----

/** Curated everyday foods (with household measures) plus every other TACO food, for searching. */
export const food = pgTable(
  "food",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    /** Lowercase, no accents: what the search looks at. */
    nameSearch: text("name_search").notNull(),
    source: text("source", { enum: ["taco", "usda"] }).notNull(),
    /** TACO 4 food number, or the USDA FoodData Central id. */
    sourceCode: text("source_code").notNull(),
    kcal100: numeric("kcal_100g", { precision: 7, scale: 2, mode: "number" }).notNull(),
    protein100: numeric("protein_100g", { precision: 6, scale: 2, mode: "number" }).notNull(),
    carb100: numeric("carb_100g", { precision: 6, scale: 2, mode: "number" }).notNull(),
    fat100: numeric("fat_100g", { precision: 6, scale: 2, mode: "number" }).notNull(),
    group: text("group", {
      enum: ["protein", "carb", "fruit", "dairy", "vegetable", "fat", "pulse", "other"],
    }).notNull(),
    proteinSource: boolean("protein_source").notNull(),
    isCommon: boolean("is_common").notNull().default(false),
    isCurated: boolean("is_curated").notNull().default(false),
    maxPerMealG: numeric("max_per_meal_g", { precision: 6, scale: 1, mode: "number" }),
  },
  (t) => [
    uniqueIndex("food_slug_idx").on(t.slug),
    index("food_group_idx").on(t.group),
    // A trigram index on name_search is created in the migration (pg_trgm).
  ],
);

export const householdMeasure = pgTable(
  "household_measure",
  {
    id: text("id").primaryKey(),
    foodId: text("food_id")
      .notNull()
      .references(() => food.id, { onDelete: "cascade" }),
    labelOne: text("label_one").notNull(),
    labelMany: text("label_many").notNull(),
    phraseOne: text("phrase_one"),
    phraseMany: text("phrase_many"),
    grams: numeric("grams", { precision: 7, scale: 2, mode: "number" }).notNull(),
    /** 0 is the default measure. */
    sort: integer("sort").notNull(),
  },
  (t) => [uniqueIndex("household_measure_food_sort_idx").on(t.foodId, t.sort)],
);

const mealEnum = ["breakfast", "lunch", "snack", "dinner"] as const;

/** One row per meal and version; the active menu is the highest version of the person. */
export const mealTemplate = pgTable(
  "meal_template",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    meal: text("meal", { enum: mealEnum }).notNull(),
    version: integer("version").notNull(),
  },
  (t) => [uniqueIndex("meal_template_user_meal_version_idx").on(t.userId, t.meal, t.version)],
);

export const mealItem = pgTable(
  "meal_item",
  {
    id: text("id").primaryKey(),
    mealTemplateId: text("meal_template_id")
      .notNull()
      .references(() => mealTemplate.id, { onDelete: "cascade" }),
    foodId: text("food_id")
      .notNull()
      .references(() => food.id),
    measureId: text("measure_id")
      .notNull()
      .references(() => householdMeasure.id),
    quantity: integer("quantity").notNull(),
    position: integer("position").notNull(),
  },
  (t) => [index("meal_item_template_idx").on(t.mealTemplateId, t.position)],
);

export type MealLogItem = { foodId: string; measureId: string; quantity: number };

export const mealLog = pgTable(
  "meal_log",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    meal: text("meal", { enum: mealEnum }).notNull(),
    status: text("status", { enum: ["done", "changed", "skipped"] }).notNull(),
    /** The meal as eaten, when it differs from the menu. */
    itemsOverride: jsonb("items_override").$type<MealLogItem[]>(),
  },
  (t) => [uniqueIndex("meal_log_user_date_meal_idx").on(t.userId, t.date, t.meal)],
);

// ---- Targets and weekly follow-up (docs/escopo.md 6 and 7) ----

/** Every change of the daily targets; the active one is the latest. */
export const nutritionTarget = pgTable(
  "nutrition_target",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    validFrom: date("valid_from", { mode: "string" }).notNull(),
    kcal: integer("kcal").notNull(),
    proteinG: integer("protein_g").notNull(),
    fatG: integer("fat_g").notNull(),
    carbG: integer("carb_g").notNull(),
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("nutrition_target_user_valid_idx").on(t.userId, t.validFrom)],
);

export type StrengthTrendJson = {
  up: string[];
  same: string[];
  down: string[];
  decliningTwoWeeks: string[];
};
const decisionStatus = ["none", "pending", "applied", "dismissed"] as const;

export const weeklyReport = pgTable(
  "weekly_report",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Monday of the week the report is about. */
    weekStart: date("week_start", { mode: "string" }).notNull(),
    weighIns: integer("weigh_ins").notNull(),
    avgWeight: numeric("avg_weight", { precision: 5, scale: 2, mode: "number" }),
    weightChangePct: numeric("weight_change_pct", { precision: 6, scale: 3, mode: "number" }),
    waistChangeCm: numeric("waist_change_cm", { precision: 5, scale: 1, mode: "number" }),
    strengthTrend: jsonb("strength_trend").$type<StrengthTrendJson>().notNull(),
    adherenceMeals: integer("adherence_meals").notNull(),
    adherenceWorkouts: integer("adherence_workouts").notNull(),
    adjustmentKcal: integer("adjustment_kcal").notNull(),
    /** Which rule decided (traceability), e.g. "fast_loss". */
    rule: text("rule").notNull(),
    adjustmentStatus: text("adjustment_status", { enum: decisionStatus }).notNull(),
    goalSuggestion: text("goal_suggestion", { enum: ["recomposition", "muscle_gain"] }),
    goalSuggestionStatus: text("goal_suggestion_status", { enum: decisionStatus }).notNull(),
    /** The report in its (up to four) fixed-template lines. */
    lines: jsonb("lines").$type<string[]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("weekly_report_user_week_idx").on(t.userId, t.weekStart)],
);

// ---- System errors (docs/escopo.md 2, "Registro de erros") ----

/** Equal errors (same message and route) add to `count` instead of making new rows. */
export const errorLog = pgTable(
  "error_log",
  {
    id: text("id").primaryKey(),
    /** Hash of message + route: what makes two errors "equal". */
    fingerprint: text("fingerprint").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    count: integer("count").notNull().default(1),
    level: text("level", { enum: ["error", "warning"] })
      .notNull()
      .default("error"),
    source: text("source", { enum: ["server", "client"] }).notNull(),
    route: text("route").notNull(),
    message: text("message").notNull(),
    /** Cut at 4 KB. Never holds passwords, tokens, cookies, connection strings or health data. */
    stack: text("stack"),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("error_log_fingerprint_idx").on(t.fingerprint),
    index("error_log_resolved_seen_idx").on(t.resolvedAt, t.lastSeenAt),
  ],
);

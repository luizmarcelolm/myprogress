import { db } from "@/db";
import {
  bodyMeasurement,
  errorLog,
  exercise,
  exerciseSubstitute,
  food,
  householdMeasure,
  invite,
  mealItem,
  mealLog,
  mealTemplate,
  nutritionTarget,
  planDay,
  planExercise,
  profile,
  progressPhoto,
  setLog,
  trainingPlan,
  user,
  userEquipment,
  weeklyReport,
  workoutSession,
} from "@/db/schema";

/**
 * Every table of the app as JSON (docs/escopo.md 2, "Backup"). Left out on purpose: passwords
 * (`account`), sessions, verification codes, the login rate counters, the fingerprint keys
 * (`passkey`) and the hash of invite tokens.
 */
export async function buildBackup() {
  const tables = {
    user: await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
      })
      .from(user),
    profile: await db.select().from(profile),
    bodyMeasurement: await db.select().from(bodyMeasurement),
    // Only the list: the image bytes would make the file huge.
    progressPhoto: await db
      .select({
        id: progressPhoto.id,
        userId: progressPhoto.userId,
        month: progressPhoto.month,
        takenOn: progressPhoto.takenOn,
      })
      .from(progressPhoto),
    userEquipment: await db.select().from(userEquipment),
    trainingPlan: await db.select().from(trainingPlan),
    planDay: await db.select().from(planDay),
    planExercise: await db.select().from(planExercise),
    workoutSession: await db.select().from(workoutSession),
    setLog: await db.select().from(setLog),
    mealTemplate: await db.select().from(mealTemplate),
    mealItem: await db.select().from(mealItem),
    mealLog: await db.select().from(mealLog),
    nutritionTarget: await db.select().from(nutritionTarget),
    weeklyReport: await db.select().from(weeklyReport),
    invite: await db
      .select({
        id: invite.id,
        createdBy: invite.createdBy,
        createdAt: invite.createdAt,
        expiresAt: invite.expiresAt,
        usedAt: invite.usedAt,
        usedBy: invite.usedBy,
        revokedAt: invite.revokedAt,
      })
      .from(invite),
    errorLog: await db.select().from(errorLog),
    exercise: await db.select().from(exercise),
    exerciseSubstitute: await db.select().from(exerciseSubstitute),
    food: await db.select().from(food),
    householdMeasure: await db.select().from(householdMeasure),
  };
  return { app: "myprogress", createdAt: new Date().toISOString(), tables };
}

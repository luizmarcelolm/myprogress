import { redirect } from "next/navigation";
import { WorkoutMode } from "@/components/workout/workout-mode";
import { getSetupState } from "@/server/profile";
import { requireUser } from "@/server/session";
import { getWorkoutScreen } from "@/server/workout-screen";

export const metadata = { title: "Treino" };

export default async function WorkoutPage() {
  const user = await requireUser();
  if ((await getSetupState(user.id)) !== "done") redirect("/configuracao");
  const data = await getWorkoutScreen(user.id);
  if (!data) redirect("/hoje");
  return <WorkoutMode data={data} />;
}

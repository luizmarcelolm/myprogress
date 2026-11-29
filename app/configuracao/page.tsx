import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { SetupWizard } from "@/components/profile/setup-wizard";
import { hasProfile } from "@/server/profile";
import { requireUser } from "@/server/session";

export const metadata = { title: "Configuração inicial" };

export default async function SetupPage() {
  const user = await requireUser();
  if (await hasProfile(user.id)) redirect("/hoje");
  return (
    <main className="mx-auto max-w-md space-y-8 p-5 pb-12">
      <SetupWizard />
      <LogoutButton />
    </main>
  );
}

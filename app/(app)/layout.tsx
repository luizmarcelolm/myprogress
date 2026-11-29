import { redirect } from "next/navigation";
import { BottomNav } from "@/components/nav/bottom-nav";
import { hasProfile } from "@/server/profile";
import { requireUser } from "@/server/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // First-time setup comes before everything else.
  if (!(await hasProfile(user.id))) redirect("/configuracao");
  return (
    <>
      <main className="mx-auto max-w-2xl p-5 pb-28">{children}</main>
      <BottomNav />
    </>
  );
}

import { redirect } from "next/navigation";
import { BottomNav } from "@/components/nav/bottom-nav";
import { PhotoPrompt } from "@/components/photos/photo-prompt";
import { needsPhotoThisMonth } from "@/server/photos";
import { getSetupState } from "@/server/profile";
import { requireUser } from "@/server/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // First-time setup comes before everything else.
  const [setup, needsPhoto] = await Promise.all([
    getSetupState(user.id),
    needsPhotoThisMonth(user.id),
  ]);
  if (setup !== "done") redirect("/configuracao");
  return (
    <>
      <main className="mx-auto max-w-2xl p-5 pb-28">{children}</main>
      <BottomNav />
      {needsPhoto && <PhotoPrompt />}
    </>
  );
}

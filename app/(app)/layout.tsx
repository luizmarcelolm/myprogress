import { BottomNav } from "@/components/nav/bottom-nav";
import { requireUser } from "@/server/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <>
      <main className="mx-auto max-w-2xl p-5 pb-28">{children}</main>
      <BottomNav />
    </>
  );
}

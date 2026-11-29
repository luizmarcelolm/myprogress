import { buildBackup } from "@/server/backup";
import { getSessionUser } from "@/server/session";
import { todayInSaoPaulo } from "@/lib/profile/age";

export const dynamic = "force-dynamic";

/** "Baixar backup": administrator only, checked on the server. Anyone else gets a plain 404. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return new Response("Not found", { status: 404 });
  const backup = await buildBackup();
  return new Response(JSON.stringify(backup), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="backup-${todayInSaoPaulo()}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

import Link from "next/link";
import { CopyButton } from "@/components/admin/copy-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { countOpenErrors, listErrors, type ErrorState } from "@/server/errors";
import { resolveErrorAction } from "@/server/error-actions";
import { requireAdminPage } from "@/server/session";

export const metadata = { title: "Erros do sistema" };

/** Technical detail, ready to copy and paste where the fix is being worked on. */
function detailOf(e: Awaited<ReturnType<typeof listErrors>>[number]): string {
  return [
    `Mensagem: ${e.message}`,
    `Tela ou ação: ${e.route}`,
    `Origem: ${e.source === "server" ? "servidor" : "navegador"}`,
    `Ocorrências: ${e.count}`,
    `Primeira vez: ${e.createdAt.toISOString()}`,
    `Última vez: ${e.lastSeenAt.toISOString()}`,
    e.stack ? `\n${e.stack}` : "",
  ].join("\n");
}

export default async function ErrorsPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  await requireAdminPage();
  const state: ErrorState = (await searchParams).estado === "resolvidos" ? "resolved" : "open";
  const [errors, open] = await Promise.all([listErrors(state), countOpenErrors()]);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Erros do sistema</h1>
      <div className="grid grid-cols-2 gap-3" role="tablist" aria-label="Filtro">
        <Button asChild variant={state === "open" ? "default" : "secondary"}>
          <Link href="/perfil/administracao/erros" role="tab" aria-selected={state === "open"}>
            Abertos ({open})
          </Link>
        </Button>
        <Button asChild variant={state === "resolved" ? "default" : "secondary"}>
          <Link
            href="/perfil/administracao/erros?estado=resolvidos"
            role="tab"
            aria-selected={state === "resolved"}
          >
            Resolvidos
          </Link>
        </Button>
      </div>
      {errors.length === 0 ? (
        <p className="text-muted-foreground" data-testid="no-errors">
          {state === "open" ? "Nenhum erro aberto." : "Nenhum erro resolvido."}
        </p>
      ) : (
        <ul className="space-y-3" aria-label="Erros">
          {errors.map((e) => (
            <li key={e.id}>
              <Card className="p-0" data-testid="error-item">
                <details>
                  <summary className="min-h-14 cursor-pointer space-y-1 p-4">
                    <span className="block text-sm text-muted-foreground">
                      {formatDateTime(e.lastSeenAt)} · {e.route} · {e.count}×
                    </span>
                    <span className="block font-semibold">{e.message}</span>
                  </summary>
                  <div className="space-y-3 border-t p-4">
                    <pre className="overflow-x-auto whitespace-pre-wrap break-words text-sm">
                      {detailOf(e)}
                    </pre>
                    <div className="flex flex-wrap gap-3">
                      <CopyButton text={detailOf(e)} />
                      {state === "open" && (
                        <form action={resolveErrorAction}>
                          <input type="hidden" name="id" value={e.id} />
                          <Button type="submit">Marcar como resolvido</Button>
                        </form>
                      )}
                    </div>
                  </div>
                </details>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

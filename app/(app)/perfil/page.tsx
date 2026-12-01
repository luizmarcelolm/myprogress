import Link from "next/link";
import { ChevronRight, Dumbbell, Fingerprint, Pencil, ShieldCheck } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { TargetSummary } from "@/components/profile/target-summary";
import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import { countOpenErrors } from "@/server/errors";
import { getProfileInput } from "@/server/profile";
import { requireUser } from "@/server/session";
import { getTargets } from "@/server/targets";

export const metadata = { title: "Perfil" };

/** "Ana Maria Souza" -> "AS" */
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "?";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-background/60 px-2 py-1.5 text-center">
      <p className="text-sm leading-tight text-muted-foreground">{label}</p>
      <p className="text-base font-bold leading-tight">{value}</p>
    </div>
  );
}

const rowClass =
  "flex min-h-12 items-center gap-3 rounded-2xl border bg-card px-4 text-lg font-semibold active:bg-muted";

export default async function ProfilePage() {
  const user = await requireUser();
  const [profile, targets, openErrors] = await Promise.all([
    getProfileInput(user.id),
    getTargets(user.id),
    user.role === "admin" ? countOpenErrors() : Promise.resolve(0),
  ]);
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Perfil</h1>

      <Card className="space-y-3 p-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-extrabold text-primary-foreground"
          >
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-bold leading-tight">{user.name}</p>
            <p className="truncate text-muted-foreground">{user.email}</p>
          </div>
        </div>
        {profile && (
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Peso" value={`${formatNumber(profile.weightKg, 1)} kg`} />
            <Stat label="Altura" value={`${formatNumber(profile.heightCm, 0)} cm`} />
            <Stat label="Treinos" value={`${profile.trainingDays}x/sem`} />
          </div>
        )}
      </Card>

      {profile && targets && (
        <TargetSummary goal={profile.goal} kcal={targets.kcal} proteinG={targets.proteinG} />
      )}

      <nav aria-label="Ações do perfil" className="space-y-1.5">
        <Link href="/perfil/dados" className={rowClass}>
          <Pencil aria-hidden className="size-5 text-primary" />
          <span className="flex-1">Editar dados</span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        <Link href="/perfil/equipamentos" className={rowClass}>
          <Dumbbell aria-hidden className="size-5 text-primary" />
          <span className="flex-1">Equipamentos da academia</span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        <Link href="/perfil/digital" className={rowClass}>
          <Fingerprint aria-hidden className="size-5 text-primary" />
          <span className="flex-1">Desbloqueio por digital</span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        {user.role === "admin" && (
          <Link href="/perfil/administracao" className={rowClass}>
            <ShieldCheck aria-hidden className="size-5 text-primary" />
            <span className="flex-1">Administração{openErrors > 0 ? ` (${openErrors})` : ""}</span>
            <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
          </Link>
        )}
      </nav>
      <LogoutButton />
    </div>
  );
}

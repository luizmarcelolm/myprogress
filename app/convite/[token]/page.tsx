import { RegisterForm } from "@/components/auth/register-form";
import { lookupInvite } from "@/server/invites";

export const metadata = { title: "Criar conta", robots: { index: false } };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const status = await lookupInvite(token);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-bold">Criar conta</h1>
      {status === "valid" ? (
        <RegisterForm token={token} />
      ) : (
        <p role="alert" className="text-destructive">
          Convite inválido ou expirado. Peça um novo ao administrador.
        </p>
      )}
    </main>
  );
}

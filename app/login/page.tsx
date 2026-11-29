import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getSessionUser } from "@/server/session";

export const metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/hoje");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-bold">Entrar</h1>
      <LoginForm />
      <p className="text-muted-foreground">
        O cadastro é só por convite. Peça um link ao administrador.
      </p>
    </main>
  );
}

import Image from "next/image";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getSessionUser } from "@/server/session";

export const metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/hoje");
  return (
    <main className="fixed inset-0 mx-auto flex w-full max-w-md flex-col items-center justify-center gap-4 overflow-hidden px-6">
      <Image
        src="/logo.png"
        alt="My Progress. Treine, evolua, conquiste."
        width={993}
        height={658}
        priority
        className="h-auto max-h-[26dvh] w-full max-w-full object-contain"
        style={{ width: "100%", height: "auto" }}
      />
      <div className="flex w-full min-w-0 flex-col gap-4">
        <h1 className="text-2xl font-bold">Entrar</h1>
        <LoginForm />
      </div>
    </main>
  );
}

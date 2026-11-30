import { PasskeyManager } from "@/components/profile/passkey-manager";
import { listPasskeys } from "@/server/passkeys";
import { requireUser } from "@/server/session";

export const metadata = { title: "Digital" };

export default async function FingerprintPage() {
  const user = await requireUser();
  const keys = await listPasskeys(user.id);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Digital</h1>
      <p className="text-muted-foreground">
        Entre no app com a digital do celular, sem digitar a senha. O e-mail e a senha continuam
        funcionando.
      </p>
      <PasskeyManager keys={keys} email={user.email} />
    </div>
  );
}

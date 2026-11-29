import { notFound } from "next/navigation";
import { ProfileEditForm } from "@/components/profile/profile-edit-form";
import { getProfileInput } from "@/server/profile";
import { requireUser } from "@/server/session";

export const metadata = { title: "Editar dados" };

export default async function EditProfilePage() {
  const user = await requireUser();
  const profile = await getProfileInput(user.id);
  if (!profile) notFound();
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Editar dados</h1>
      <ProfileEditForm initial={profile} />
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PHOTO_PROMPT_SKIPPED_KEY } from "@/components/photos/photo-prompt";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    // "Agora não" on the photo popup only lasts until the person leaves: the next login asks again.
    sessionStorage.removeItem(PHOTO_PROMPT_SKIPPED_KEY);
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <Button type="button" variant="secondary" size="full" onClick={onClick} disabled={pending}>
      Sair
    </Button>
  );
}

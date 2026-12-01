import { idSchema } from "@/lib/schemas/auth";
import { getPhotoImage } from "@/server/photos";
import { getSessionUser } from "@/server/session";

export const dynamic = "force-dynamic";

/** A progress photo, only for its owner. Anyone else gets a plain 404. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  const id = idSchema.safeParse((await params).id);
  if (!user || !id.success) return new Response("Not found", { status: 404 });
  const photo = await getPhotoImage(user.id, id.data);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(photo.data), {
    headers: {
      "Content-Type": photo.mime,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

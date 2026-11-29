import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/server/auth";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
};

/** Current user, or null. A blocked user counts as signed out even with a live cookie. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, role, status } = session.user as typeof session.user & {
    role?: string;
    status?: string;
  };
  if (status === "blocked") return null;
  return { id, name, email, role: role === "admin" ? "admin" : "user" };
});

/** For pages: sends visitors without a session to the login. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** For admin pages: anyone who is not an admin gets a plain 404. */
export async function requireAdminPage(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") notFound();
  return user;
}

/** For Server Actions: checked on the server on every call. */
export async function assertAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") throw new Error("Forbidden");
  return user;
}

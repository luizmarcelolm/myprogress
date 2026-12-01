import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { withAppLabel } from "@/lib/auth/passkey-label";
import { logError } from "@/server/errors";

/**
 * A passkey belongs to the site address it was created on (WebAuthn "relying party"), so it is taken
 * from BETTER_AUTH_URL: localhost on the computer, the Vercel address in production.
 */
function siteHost(): string {
  try {
    return new URL(process.env.BETTER_AUTH_URL ?? "").hostname;
  } catch {
    return "localhost";
  }
}

export const auth = betterAuth({
  // Better Auth hides why a fingerprint login failed behind one generic answer. The reason (for
  // example "Unexpected origin", never a secret) goes to error_log, which the admin can read.
  logger: {
    log: (level, message, ...args) => {
      if (level !== "error") return;
      const cause = args.find((arg): arg is Error => arg instanceof Error);
      void logError({
        source: "server",
        route: "/api/auth",
        message: cause ? `${message}: ${cause.message}` : message,
        stack: cause?.stack ?? null,
      });
    },
  },
  // The fingerprint plugin answers most failures with an "expected" error (Challenge not found,
  // Passkey not found, Authentication failed...). Those are logged too, as warnings, so the real
  // reason a fingerprint login failed can be read in the admin error list.
  onAPIError: {
    onError: (error) => {
      const body = (error as { body?: { code?: unknown; message?: unknown } }).body;
      const code = typeof body?.code === "string" ? body.code : "";
      if (!/PASSKEY|CHALLENGE|AUTHENTICATION|ORIGIN|REGISTRATION|AUTH_CANCELLED/.test(code)) return;
      void logError({
        source: "server",
        route: "/api/auth (digital)",
        level: "warning",
        message: `${code}: ${typeof body?.message === "string" ? body.message : ""}`,
      });
    },
  },
  hooks: {
    // The phone shows the passkey's display name; the plugin sets it to the e-mail. Show only the app name.
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/passkey/generate-register-options") return;
      const labelled = withAppLabel(ctx.context.returned);
      if (labelled) return ctx.json(labelled);
    }),
  },
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    // Closed registration: accounts are created only through the invite flow
    // (server/invites.ts) or `npm run create-admin`.
    disableSignUp: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "user", input: false },
      status: { type: "string", required: false, defaultValue: "active", input: false },
    },
  },
  rateLimit: {
    enabled: process.env.RATE_LIMIT_DISABLED !== "1",
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
      // Fingerprint sign-in: the phone must sign a one-time challenge, so guessing is not possible,
      // but the endpoints are still limited like the password login.
      "/passkey/generate-authenticate-options": { window: 60, max: 10 },
      "/passkey/verify-authentication": { window: 60, max: 10 },
    },
  },
  databaseHooks: {
    session: {
      create: {
        // A blocked user can never open a session.
        before: async (session) => {
          const [row] = await db
            .select({ status: schema.user.status })
            .from(schema.user)
            .where(eq(schema.user.id, session.userId))
            .limit(1);
          if (!row || row.status === "blocked") {
            throw new APIError("FORBIDDEN", { message: "Conta indisponível." });
          }
        },
      },
    },
  },
  plugins: [
    passkey({
      rpID: siteHost(),
      rpName: "My Progress",
      // Fingerprint (or the phone's screen lock) is always checked, and the key is the phone's own.
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        residentKey: "required",
        userVerification: "required",
      },
    }),
    nextCookies(), // keep last
  ],
});

import { cleanupE2eData, seedUser, uniqueEmail } from "./helpers";

export default async function globalSetup() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is required for e2e (use a test database/branch, not production).",
    );
  }
  await cleanupE2eData();
  const email = uniqueEmail("admin");
  await seedUser(email, "admin");
  // Inherited by the test workers.
  process.env.E2E_ADMIN_EMAIL = email;
}

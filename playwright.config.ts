import { defineConfig, devices } from "@playwright/test";

try {
  process.loadEnvFile(".env.local");
} catch {
  // CI provides the variables
}

import { BASE_URL, E2E_PORT } from "./tests/e2e/config";

// The app must know its own address; e2e always runs against the local server.
process.env.BETTER_AUTH_URL = BASE_URL;

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  workers: 1,
  // The Neon free database may be asleep on the first requests.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: BASE_URL, trace: "retain-on-failure", locale: "pt-BR" },
  // Mobile first: every flow runs in a phone viewport.
  projects: [{ name: "mobile", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: process.env.CI
      ? `npm run start -- -p ${E2E_PORT}`
      : `npm run build && npm run start -- -p ${E2E_PORT}`,
    url: `${BASE_URL}/login`,
    reuseExistingServer: false,
    timeout: 240_000,
    // Rate limiting is covered separately; e2e logs in many times from one IP.
    env: { RATE_LIMIT_DISABLED: "1", BETTER_AUTH_URL: BASE_URL },
  },
});

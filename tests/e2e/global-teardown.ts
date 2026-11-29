import { cleanupE2eData } from "./helpers";

export default async function globalTeardown() {
  await cleanupE2eData();
}

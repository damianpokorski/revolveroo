import { defineConfig, devices } from "@playwright/test";
import baseConfig from "./playwright.config";

// Generates the PNGs embedded in the docs site (apps/docs). Reuses the main config's
// webServer entries, seeded data file and fixture server, but points at the showcase spec
// only — the main config ignores `e2e/showcase/`, so these never run as part of `test:e2e`.
export default defineConfig({
  ...baseConfig,
  testDir: "./e2e/showcase",
  testIgnore: undefined,
  projects: [
    {
      name: "showcase",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        launchOptions: {
          // Matches how the Music Assistant guide tells people to launch a real
          // kiosk browser. Without it the audio context starts suspended, and the
          // "tap to enable audio" banner lands across the now-playing screenshot —
          // which is the state a correctly-set-up kiosk never actually shows.
          args: ["--autoplay-policy=no-user-gesture-required"],
        },
      },
    },
  ],
});

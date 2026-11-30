/**
 * Public (browser) configuration. Next.js inlines `process.env.NEXT_PUBLIC_*`
 * at build time, so each variable must be referenced literally here.
 */
const firebaseProjectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "demo-good-deeds";
const emulatorFlag = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS;

export const ENV = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4100/v1",
  firebase: {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "demo-key",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "demo-good-deeds.firebaseapp.com",
    projectId: firebaseProjectId,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || undefined,
  },
  /**
   * Use the local emulators. Defaults to on for "demo-" projects, which only
   * exist in the emulator — so a fresh checkout works without a .env.local.
   */
  useFirebaseEmulators: emulatorFlag ? emulatorFlag === "true" : firebaseProjectId.startsWith("demo-"),
  authEmulatorUrl: process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL ?? "http://127.0.0.1:9099",
} as const;

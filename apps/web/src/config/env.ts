/**
 * Public (browser) configuration. Next.js inlines `process.env.NEXT_PUBLIC_*`
 * at build time, so each variable must be referenced literally here.
 */
export const ENV = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4100/v1",
  firebase: {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "demo-key",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "demo-good-deeds.firebaseapp.com",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "demo-good-deeds",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || undefined,
  },
  useFirebaseEmulators: process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true",
  authEmulatorUrl: process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL ?? "http://127.0.0.1:9099",
} as const;

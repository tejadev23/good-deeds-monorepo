import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";

import { ENV } from "@/config/env";

let auth: Auth | null = null;

function firebaseApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(ENV.firebase);
}

/**
 * The browser's Firebase Auth instance, created on first use. With
 * NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true it talks to the local Auth emulator
 * (no real accounts). Firebase is only used for sign-in — data goes through the API.
 */
export function firebaseAuth(): Auth {
  if (auth) return auth;
  if (typeof window === "undefined") throw new Error("Firebase Auth is only available in the browser");
  auth = getAuth(firebaseApp());
  if (ENV.useFirebaseEmulators && !auth.emulatorConfig) {
    connectAuthEmulator(auth, ENV.authEmulatorUrl, { disableWarnings: true });
  }
  return auth;
}

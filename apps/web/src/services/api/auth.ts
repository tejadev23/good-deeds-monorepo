import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";

import { firebaseAuth } from "@/lib/firebase";

import type { AuthIdentity, AuthService } from "../contracts";
import { ApiError } from "../errors";
import { onAccountSuspended } from "./http";

const FIREBASE_MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "That email and password don't match. Try again or reset your password.",
  "auth/wrong-password": "That email and password don't match. Try again or reset your password.",
  "auth/user-not-found": "That email and password don't match. Try again or reset your password.",
  "auth/invalid-email": "That doesn't look like an email address.",
  "auth/email-already-in-use": "There's already an account with that email. Sign in instead.",
  "auth/weak-password": "Use at least 6 characters for your password.",
  "auth/too-many-requests": "Too many attempts. Wait a minute and try again.",
  "auth/network-request-failed": "We can't reach the sign-in service. Check your connection.",
  "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups and try again.",
  "auth/account-exists-with-different-credential": "You already signed up with this email another way. Use that method.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/operation-not-allowed": "This sign-in method isn't enabled for this Firebase project.",
};

const CONFIG_HINT = "Sign-in isn't configured correctly. Check the NEXT_PUBLIC_FIREBASE_* settings (or start the emulator with `pnpm dev`).";

/** Closing the Google window isn't an error worth showing. */
const SILENT_CODES = new Set(["auth/popup-closed-by-user", "auth/cancelled-popup-request"]);

async function friendly<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (!(error instanceof FirebaseError)) throw error;
    const isConfigError = error.code.startsWith("auth/api-key") || error.code === "auth/configuration-not-found" || error.code === "auth/invalid-api-key";
    const fallback = isConfigError ? CONFIG_HINT : "Sign-in failed. Please try again.";
    const message = SILENT_CODES.has(error.code) ? "" : (FIREBASE_MESSAGES[error.code] ?? fallback);
    throw new ApiError(0, error.code, message);
  }
}

function toIdentity(user: User | null): AuthIdentity | null {
  if (!user?.email) return null;
  return {
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    usesPassword: user.providerData.some((provider) => provider.providerId === "password"),
  };
}

export const apiAuthService: AuthService = {
  onChange(listener) {
    return onAuthStateChanged(firebaseAuth(), (user) => listener(toIdentity(user)));
  },

  onSuspended: onAccountSuspended,

  async signInWithGoogle() {
    await friendly(() => signInWithPopup(firebaseAuth(), new GoogleAuthProvider()));
  },

  async signInWithEmail(email, password) {
    await friendly(() => signInWithEmailAndPassword(firebaseAuth(), email.trim(), password));
  },

  async signUpWithEmail(email, password) {
    const { user } = await friendly(() => createUserWithEmailAndPassword(firebaseAuth(), email.trim(), password));
    await friendly(() => sendEmailVerification(user));
  },

  async sendPasswordReset(email) {
    try {
      await friendly(() => sendPasswordResetEmail(firebaseAuth(), email.trim()));
    } catch (error) {
      // Don't reveal whether an account exists for this email.
      if (error instanceof ApiError && error.code === "auth/user-not-found") return;
      throw error;
    }
  },

  async resendVerification() {
    const user = firebaseAuth().currentUser;
    if (user) await friendly(() => sendEmailVerification(user));
  },

  async refresh() {
    const user = firebaseAuth().currentUser;
    if (!user) return null;
    await friendly(() => user.reload());
    // New token so the API sees the updated email_verified claim.
    await user.getIdToken(true);
    return toIdentity(firebaseAuth().currentUser);
  },

  async signOut() {
    await signOut(firebaseAuth());
  },
};

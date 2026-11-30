"use client";

import { useState } from "react";

import { errorMessage, services } from "@/services";

export type AuthMode = "signin" | "signup" | "reset";
type Pending = "google" | "email" | null;

/**
 * Sign in, sign up and password reset. After a successful sign-in the
 * session store picks up the new identity and the route guard moves on.
 */
export function useAuthForm() {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);

  const run = async (kind: Exclude<Pending, null>, action: () => Promise<void>) => {
    setError(null);
    setNotice(null);
    setPending(kind);
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err, "") || null);
    } finally {
      setPending(null);
    }
  };

  const submit = () => {
    if (!email.trim()) return setError("Enter your email address.");
    if (mode === "reset") {
      return void run("email", async () => {
        await services.auth.sendPasswordReset(email);
        setNotice("If there's an account for that email, a reset link is on its way.");
      });
    }
    if (!password) return setError("Enter your password.");
    void run("email", () => (mode === "signup" ? services.auth.signUpWithEmail(email, password) : services.auth.signInWithEmail(email, password)));
  };

  const changeMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  return {
    mode,
    email,
    password,
    error,
    notice,
    pending,
    setEmail: (value: string) => {
      setEmail(value);
      setError(null);
    },
    setPassword: (value: string) => {
      setPassword(value);
      setError(null);
    },
    changeMode,
    submit,
    signInWithGoogle: () => void run("google", () => services.auth.signInWithGoogle()),
  };
}

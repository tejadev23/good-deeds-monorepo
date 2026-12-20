"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { LIMITS, usernameSchema } from "@repo/shared";
import { ROUTES } from "@/config/routes";
import { errorMessage, isApiError, services } from "@/services";
import { useSessionStore } from "@/store/sessionStore";
import type { DeedCategory } from "@/types";

export const ONBOARDING_LIMITS = { name: LIMITS.name, location: LIMITS.location };

const CHECK_DELAY_MS = 400;

export type UsernameCheck =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "available" }
  | { state: "unavailable"; reason: string };

/** Suggests a username from an email or name: lowercase, safe characters only. */
function suggestUsername(source: string) {
  const base = source.split("@")[0]!.toLowerCase().replace(/[^a-z0-9_.]/g, "").replace(/^[._]+|[._]+$/g, "");
  return base.length >= 3 ? base.slice(0, 24) : "";
}

/** First-time setup: pick a username (checked live), name, location and interests. */
export function useOnboarding() {
  const router = useRouter();
  const me = useSessionStore((s) => s.me);
  const identity = useSessionStore((s) => s.identity);
  const [username, setUsername] = useState(() => suggestUsername(identity?.email ?? me?.name ?? ""));
  const [name, setName] = useState(me?.name ?? "");
  const [location, setLocation] = useState("");
  const [interests, setInterests] = useState<DeedCategory[]>([]);
  const [check, setCheck] = useState<UsernameCheck>({ state: "idle" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const value = username.trim().toLowerCase();
    if (!value) {
      setCheck({ state: "idle" });
      return;
    }
    const local = usernameSchema.safeParse(value);
    if (!local.success) {
      setCheck({ state: "unavailable", reason: local.error.issues[0]?.message ?? "That username won't work" });
      return;
    }
    setCheck({ state: "checking" });
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const result = await services.me.usernameAvailable(value);
        if (cancelled) return;
        setCheck(result.available ? { state: "available" } : { state: "unavailable", reason: result.reason ?? "That username is taken" });
      } catch {
        if (!cancelled) setCheck({ state: "idle" });
      }
    }, CHECK_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username]);

  const toggleInterest = (category: DeedCategory) =>
    setInterests((prev) => (prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]));

  const canSubmit = check.state === "available" && name.trim().length > 0 && !submitting;

  const submit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const updated = await services.me.onboard({
        username: username.trim().toLowerCase(),
        name: name.trim(),
        location: location.trim(),
        interests,
      });
      useSessionStore.getState().setMe(updated);
      toast.success(`Welcome, ${updated.name.split(" ")[0]} 🌱`);
      router.replace(ROUTES.feed);
    } catch (error) {
      if (isApiError(error, "conflict")) setCheck({ state: "unavailable", reason: error.message });
      else toast.error(errorMessage(error));
      setSubmitting(false);
    }
  };

  return {
    email: identity?.email ?? me?.email ?? "",
    username,
    setUsername,
    check,
    name,
    setName,
    location,
    setLocation,
    interests,
    toggleInterest,
    canSubmit,
    submitting,
    submit,
  };
}

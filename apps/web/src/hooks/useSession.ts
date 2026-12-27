"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";

import { ROUTES } from "@/config/routes";
import { errorMessage } from "@/services";
import { useSessionStore, type SessionStatus } from "@/store/sessionStore";
import type { Me } from "@/types";

/** Starts listening to Firebase sign-in once for the whole app. */
export function useSessionBootstrap() {
  useEffect(() => {
    useSessionStore.getState().start();
  }, []);
}

export function useSession() {
  return useSessionStore(useShallow((s) => ({ status: s.status, me: s.me, identity: s.identity, error: s.error, retry: s.retry })));
}

/** The signed-in member. Only call below a guard that guarantees one. */
export function useMe(): Me | null {
  return useSessionStore((s) => s.me);
}

type Area = "home" | "app" | "auth" | "onboarding";

/** Where each session status belongs, per area. `null` = stay. */
const REDIRECTS: Record<Area, Partial<Record<SessionStatus, string>>> = {
  home: { anonymous: ROUTES.login, onboarding: ROUTES.onboarding, member: ROUTES.feed },
  app: { anonymous: ROUTES.login, onboarding: ROUTES.onboarding },
  auth: { member: ROUTES.feed, onboarding: ROUTES.onboarding },
  onboarding: { anonymous: ROUTES.login, member: ROUTES.feed },
};

const ALLOWED: Record<Area, SessionStatus | null> = { home: null, app: "member", auth: "anonymous", onboarding: "onboarding" };

/**
 * Sends people to the right place: signed-out → sign-in, signed-in without a
 * username → onboarding, members away from the auth pages. `blocked` means
 * show `SessionError` instead: the account can't be loaded or is suspended.
 */
export function useRouteGuard(area: Area) {
  const router = useRouter();
  const { status } = useSession();
  const target = REDIRECTS[area][status];

  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);

  return { allowed: status === ALLOWED[area], blocked: status === "error" || status === "suspended" };
}

export function useSignOut() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    try {
      await useSessionStore.getState().signOut();
      router.replace(ROUTES.login);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSigningOut(false);
    }
  };

  return { signingOut, signOut };
}

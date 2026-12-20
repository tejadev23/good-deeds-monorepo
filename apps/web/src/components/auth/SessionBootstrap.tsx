"use client";

import { useSessionBootstrap } from "@/hooks/useSession";

/** Restores the Firebase session once for the whole app. Renders nothing. */
export function SessionBootstrap() {
  useSessionBootstrap();
  return null;
}

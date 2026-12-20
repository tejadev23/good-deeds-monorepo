"use client";

import { SessionError } from "@/components/auth/SessionError";
import { ShellSkeleton } from "@/components/layout/ShellSkeleton";
import { useRouteGuard } from "@/hooks/useSession";

/** Sends people to the feed, onboarding or sign-in. */
export default function HomePage() {
  const { status } = useRouteGuard("home");
  if (status === "error") return <SessionError />;
  return <ShellSkeleton label="Welcome to Good Deeds" />;
}

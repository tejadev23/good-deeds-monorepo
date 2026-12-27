"use client";

import { DangerCircleLinear, RestartLinear, UserBlockLinear } from "solar-icon-set";

import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { useSession, useSignOut } from "@/hooks/useSession";

/** Signed in with Firebase, but the account can't be used: it's suspended, or the API couldn't load it. */
export function SessionError() {
  const { status, error, retry } = useSession();
  const { signingOut, signOut } = useSignOut();

  const suspended = status === "suspended";

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <EmptyState
        icon={suspended ? UserBlockLinear : DangerCircleLinear}
        title={suspended ? "Your account is suspended" : "We couldn't load your account"}
        description={
          suspended
            ? "You can't use Good Deeds for now, and your deeds and comments are hidden from others."
            : (error ?? "Check your connection and try again.")
        }
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void signOut()} loading={signingOut}>
              Sign out
            </Button>
            <Button size="sm" onClick={() => void retry()}>
              <RestartLinear size={16} /> {suspended ? "Check again" : "Try again"}
            </Button>
          </div>
        }
      />
    </div>
  );
}

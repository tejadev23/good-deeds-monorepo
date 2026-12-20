"use client";

import { DangerCircleLinear, RestartLinear } from "solar-icon-set";

import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { useSession, useSignOut } from "@/hooks/useSession";

/** Signed in with Firebase, but the API couldn't load the account. */
export function SessionError() {
  const { error, retry } = useSession();
  const { signingOut, signOut } = useSignOut();

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <EmptyState
        icon={DangerCircleLinear}
        title="We couldn't load your account"
        description={error ?? "Check your connection and try again."}
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void signOut()} loading={signingOut}>
              Sign out
            </Button>
            <Button size="sm" onClick={() => void retry()}>
              <RestartLinear size={16} /> Try again
            </Button>
          </div>
        }
      />
    </div>
  );
}

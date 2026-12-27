"use client";

import { useEffect, useState } from "react";

import { useAdminStore } from "@/store/adminStore";

import { useIsAdmin } from "./useAdmin";

/** "Yourself" in the post-as picker. */
export const POST_AS_SELF = "self";

/**
 * Admins can publish as one of the team accounts. Returns the choices (empty
 * for everyone else) and the team account id to act as, if one is picked.
 */
export function usePostAs() {
  const isAdmin = useIsAdmin();
  const teams = useAdminStore((s) => s.teamAccounts);
  const [value, setValue] = useState<string>(POST_AS_SELF);

  useEffect(() => {
    if (isAdmin) void useAdminStore.getState().loadTeamAccounts();
  }, [isAdmin]);

  return {
    teams: isAdmin ? (teams ?? []) : [],
    value,
    setValue,
    actAs: value === POST_AS_SELF ? undefined : value,
  };
}

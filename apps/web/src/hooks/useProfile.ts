"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { errorMessage, services } from "@/services";
import { LIST_KEYS } from "@/store/listKeys";
import { useUserStore } from "@/store/userStore";

import { useDeedList, usePeopleList } from "./useCursorList";

/** A person's profile and their deeds. */
export function useProfile(username: string) {
  const profile = useUserStore((s) => s.profiles[username]);
  const status = useUserStore((s) => (username ? (s.profileStatus[username] ?? "idle") : "missing"));
  const reload = useCallback(() => {
    if (username) void useUserStore.getState().loadProfile(username);
  }, [username]);
  useEffect(reload, [reload]);

  const deeds = useDeedList(profile ? LIST_KEYS.author(username) : null, (cursor) => services.deeds.list({ author: username }, cursor));
  return { profile, status, reload, deeds };
}

export type FollowTab = "followers" | "following";

/** Followers / following for the profile dialog. Loads only the open tab. */
export function useFollowList(username: string, tab: FollowTab | null) {
  const followers = usePeopleList(tab === "followers" ? LIST_KEYS.followers(username) : null, (cursor) =>
    services.users.followers(username, cursor),
  );
  const following = usePeopleList(tab === "following" ? LIST_KEYS.following(username) : null, (cursor) =>
    services.users.following(username, cursor),
  );
  return tab === "following" ? following : followers;
}

/** Follow / unfollow. `initial` is used until the store knows better (e.g. suggestions are never followed). */
export function useFollow(username: string, initial = false) {
  const following = useUserStore((s) => s.following[username]) ?? initial;
  const [pending, setPending] = useState(false);

  const toggle = async () => {
    setPending(true);
    try {
      await useUserStore.getState().setFollowing(username, !following);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  };

  return { following, pending, toggle };
}

/** Vouch and block on someone else's profile. */
export function useProfileActions(username: string) {
  const [pending, setPending] = useState<"vouch" | "block" | null>(null);

  const run = async (kind: "vouch" | "block", action: () => Promise<void>, success: string) => {
    setPending(kind);
    try {
      await action();
      toast.success(success);
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      setPending(null);
    }
  };

  const store = useUserStore.getState;
  return {
    pending,
    setVouched: (vouch: boolean) =>
      run("vouch", () => store().setVouched(username, vouch), vouch ? "Thanks for vouching for them" : "Vouch removed"),
    setBlocked: (block: boolean) =>
      run("block", () => store().setBlocked(username, block), block ? "Blocked. You won't see each other's deeds." : "Unblocked"),
  };
}

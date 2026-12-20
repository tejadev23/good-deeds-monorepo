import { create } from "zustand";

import { isApiError, services } from "@/services";
import type { Profile, SuggestedUser, UserSummary } from "@/types";

import type { LoadStatus } from "./types";

type ProfileStatus = LoadStatus | "missing";

interface UserState {
  /** People seen in lists (search, followers…), by id. */
  byId: Record<string, UserSummary>;
  /** Full profiles, by username. */
  profiles: Record<string, Profile>;
  profileStatus: Record<string, ProfileStatus>;
  /** Whether the viewer follows someone, by username — seeded from profiles and suggestions. */
  following: Record<string, boolean>;
  /** People to follow. Kept for the session so a card doesn't vanish the moment you follow. */
  suggested: SuggestedUser[];
  suggestedStatus: LoadStatus;
  loadSuggested: () => Promise<void>;
  keep: (people: UserSummary[]) => void;
  loadProfile: (username: string) => Promise<void>;
  setFollowing: (username: string, follow: boolean) => Promise<void>;
  setVouched: (username: string, vouch: boolean) => Promise<void>;
  setBlocked: (username: string, block: boolean) => Promise<void>;
  reset: () => void;
}

const INITIAL = { byId: {}, profiles: {}, profileStatus: {}, following: {}, suggested: [], suggestedStatus: "idle" as LoadStatus };

export const useUserStore = create<UserState>((set, get) => {
  const updateProfile = (username: string, change: (profile: Profile) => Profile) => {
    const profile = get().profiles[username];
    if (profile) set({ profiles: { ...get().profiles, [username]: change(profile) } });
  };

  /** Applies an optimistic change, runs the call, and restores the previous state if it fails. */
  async function optimistic(apply: () => void, call: () => Promise<void>) {
    const before = { profiles: get().profiles, following: get().following };
    apply();
    try {
      await call();
    } catch (error) {
      set(before);
      throw error;
    }
  }

  return {
    ...INITIAL,

    keep: (people) => {
      if (people.length) set({ byId: { ...get().byId, ...Object.fromEntries(people.map((person) => [person.id, person])) } });
    },

    loadSuggested: async () => {
      if (get().suggestedStatus === "ready" || get().suggestedStatus === "loading") return;
      set({ suggestedStatus: "loading" });
      try {
        const suggested = await services.users.suggested(6);
        set({ suggested, suggestedStatus: "ready" });
      } catch {
        set({ suggestedStatus: "error" });
      }
    },

    loadProfile: async (username) => {
      const known = get().profiles[username];
      set({ profileStatus: { ...get().profileStatus, [username]: known ? "ready" : "loading" } });
      try {
        const profile = await services.users.profile(username);
        set({
          profiles: { ...get().profiles, [username]: profile },
          profileStatus: { ...get().profileStatus, [username]: "ready" },
          following: { ...get().following, [username]: profile.viewer.following },
        });
      } catch (error) {
        const status = isApiError(error) && error.status === 404 ? "missing" : "error";
        set({ profileStatus: { ...get().profileStatus, [username]: status } });
      }
    },

    setFollowing: (username, follow) =>
      optimistic(
        () => {
          set({ following: { ...get().following, [username]: follow } });
          updateProfile(username, (p) => ({
            ...p,
            viewer: { ...p.viewer, following: follow },
            stats: { ...p.stats, followers: Math.max(0, p.stats.followers + (follow ? 1 : -1)) },
          }));
        },
        () => services.users.setFollowing(username, follow),
      ),

    setVouched: (username, vouch) =>
      optimistic(
        () =>
          updateProfile(username, (p) => ({
            ...p,
            viewer: { ...p.viewer, vouched: vouch },
            stats: { ...p.stats, vouches: Math.max(0, p.stats.vouches + (vouch ? 1 : -1)) },
          })),
        () => services.users.setVouched(username, vouch),
      ),

    setBlocked: async (username, block) => {
      await services.users.setBlocked(username, block);
      // Blocking removes follows both ways; reload so counts and flags are right.
      set({ following: { ...get().following, [username]: false } });
      await get().loadProfile(username);
    },

    reset: () => set(INITIAL),
  };
});

import { create } from "zustand";

import { errorMessage, services, type AuthIdentity } from "@/services";
import type { Me } from "@/types";

import { useAdminStore } from "./adminStore";
import { useCommentStore } from "./commentStore";
import { useDeedStore } from "./deedStore";
import { useFeedStore } from "./feedStore";
import { useListStore } from "./listStore";
import { useNotificationStore } from "./notificationStore";
import { useUserStore } from "./userStore";

/**
 * checking → anonymous (signed out) | onboarding (signed in, no username yet) | member.
 * `error` means Firebase signed someone in but the API couldn't be reached.
 * `suspended` can happen at any moment: an admin suspended the signed-in account.
 */
export type SessionStatus = "checking" | "anonymous" | "onboarding" | "member" | "error" | "suspended";

interface SessionState {
  status: SessionStatus;
  identity: AuthIdentity | null;
  me: Me | null;
  error: string | null;
  /** Subscribes to Firebase once; safe to call repeatedly. */
  start: () => void;
  retry: () => Promise<void>;
  setMe: (me: Me) => void;
  setIdentity: (identity: AuthIdentity | null) => void;
  signOut: () => Promise<void>;
}

/** Everything cached for one viewer (viewer flags, notifications…) is dropped when the account changes. */
function clearViewerData() {
  useDeedStore.getState().reset();
  useListStore.getState().reset();
  useUserStore.getState().reset();
  useCommentStore.getState().reset();
  useNotificationStore.getState().reset();
  useFeedStore.getState().reset();
  useAdminStore.getState().reset();
}

let started = false;

export const useSessionStore = create<SessionState>((set, get) => {
  async function loadMe() {
    try {
      const me = await services.me.get();
      set({ me, status: me.onboarded ? "member" : "onboarding", error: null });
    } catch (error) {
      if (get().status === "suspended") return; // `onSuspended` already handled it
      set({ status: "error", error: errorMessage(error) });
    }
  }

  return {
    status: "checking",
    identity: null,
    me: null,
    error: null,

    start: () => {
      if (started) return;
      started = true;
      services.auth.onSuspended(() => {
        clearViewerData();
        set({ status: "suspended", me: null, error: null });
      });
      services.auth.onChange((identity) => {
        if (identity?.uid !== get().identity?.uid) clearViewerData();
        if (!identity) {
          set({ status: "anonymous", identity: null, me: null, error: null });
          return;
        }
        set({ identity, status: "checking" });
        void loadMe();
      });
    },

    retry: async () => {
      set({ status: "checking" });
      await loadMe();
    },

    setMe: (me) => set({ me, status: me.onboarded ? "member" : "onboarding" }),
    setIdentity: (identity) => set({ identity }),

    signOut: async () => {
      await services.auth.signOut();
    },
  };
});

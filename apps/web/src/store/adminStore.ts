import { create } from "zustand";

import { errorMessage, services } from "@/services";
import type { AdminAction, AdminOverview, AdminReport, AdminUser } from "@/types";

import { LIST_KEYS } from "./listKeys";
import { useListStore } from "./listStore";
import type { LoadStatus } from "./types";

/**
 * Admin area data. Lists of ids live in `listStore` (keys in `LIST_KEYS.admin*`);
 * the items live here so an action on a person updates every list they're in.
 */
interface AdminState {
  overview: AdminOverview | null;
  overviewStatus: LoadStatus;
  overviewError: string | null;
  users: Record<string, AdminUser>;
  reports: Record<string, AdminReport>;
  actions: Record<string, AdminAction>;
  loadOverview: () => Promise<void>;
  keepUsers: (items: AdminUser[]) => void;
  keepReports: (items: AdminReport[]) => void;
  keepActions: (items: AdminAction[]) => void;
  patchUser: (id: string, patch: Partial<AdminUser>) => void;
  /** Resolving a report closes every open report about the same thing. */
  dropReportsAbout: (report: AdminReport) => void;
  reset: () => void;
}

const byId = <T extends { id: string }>(items: T[]) => Object.fromEntries(items.map((item) => [item.id, item]));

const INITIAL = {
  overview: null,
  overviewStatus: "idle" as LoadStatus,
  overviewError: null,
  users: {},
  reports: {},
  actions: {},
};

export const useAdminStore = create<AdminState>((set, get) => ({
  ...INITIAL,

  loadOverview: async () => {
    set((s) => ({ overviewStatus: s.overview ? "ready" : "loading", overviewError: null }));
    try {
      set({ overview: await services.admin.overview(), overviewStatus: "ready" });
    } catch (error) {
      set((s) => ({ overviewStatus: s.overview ? "ready" : "error", overviewError: errorMessage(error) }));
    }
  },

  keepUsers: (items) => set((s) => ({ users: { ...s.users, ...byId(items) } })),
  keepReports: (items) => set((s) => ({ reports: { ...s.reports, ...byId(items) } })),
  keepActions: (items) => set((s) => ({ actions: { ...s.actions, ...byId(items) } })),

  patchUser: (id, patch) =>
    set((s) => {
      const user = s.users[id];
      return user ? { users: { ...s.users, [id]: { ...user, ...patch } } } : s;
    }),

  dropReportsAbout: (report) => {
    const same = Object.values(get().reports).filter((r) => r.targetType === report.targetType && r.targetId === report.targetId);
    for (const r of same) useListStore.getState().removeFrom(LIST_KEYS.adminReports, r.id);
  },

  reset: () => set(INITIAL),
}));

import { create } from "zustand";

import type { Page } from "@/types";
import { errorMessage } from "@/services";

import type { LoadStatus } from "./types";

/**
 * Cursor-paginated lists (feeds, saved, profile deeds, people…), keyed by a
 * string such as `feed:all:environment`. Lists hold ids only; the items live
 * in their own stores (deeds, people) so a like or follow shows everywhere.
 */
export interface ListEntry {
  ids: string[];
  nextCursor: string | null;
  status: LoadStatus;
  loadingMore: boolean;
  error: string | null;
}

export type PageFetcher<T> = (cursor?: string) => Promise<Page<T>>;
type Keep<T> = (items: T[]) => void;

export const EMPTY_LIST: ListEntry = { ids: [], nextCursor: null, status: "idle", loadingMore: false, error: null };

interface ListState {
  lists: Record<string, ListEntry>;
  /** Loads the first page. Cached lists are kept unless `force` (pull-to-refresh, filters changed…). */
  load: <T extends { id: string }>(key: string, fetchPage: PageFetcher<T>, keep: Keep<T>, force?: boolean) => Promise<void>;
  loadMore: <T extends { id: string }>(key: string, fetchPage: PageFetcher<T>, keep: Keep<T>) => Promise<void>;
  prepend: (key: string, id: string) => void;
  removeFrom: (key: string, id: string) => void;
  /** Drops an id from every list (e.g. a deleted deed). */
  removeId: (id: string) => void;
  reset: () => void;
}

/** Latest request per list, so a slow old response never overwrites a newer one. */
const latestRequest = new Map<string, number>();
let requestSeq = 0;

export const useListStore = create<ListState>((set, get) => {
  const patch = (key: string, next: Partial<ListEntry>) =>
    set((state) => ({ lists: { ...state.lists, [key]: { ...(state.lists[key] ?? EMPTY_LIST), ...next } } }));

  return {
    lists: {},

    load: async (key, fetchPage, keep, force = false) => {
      const current = get().lists[key];
      if (current && !force && (current.status === "ready" || current.status === "loading")) return;
      const request = ++requestSeq;
      latestRequest.set(key, request);
      // Keep showing what we have while refreshing.
      patch(key, { status: current?.ids.length ? "ready" : "loading", error: null });
      try {
        const page = await fetchPage();
        if (latestRequest.get(key) !== request) return;
        keep(page.items);
        patch(key, { ids: page.items.map((item) => item.id), nextCursor: page.nextCursor, status: "ready", loadingMore: false });
      } catch (error) {
        if (latestRequest.get(key) !== request) return;
        patch(key, { status: current?.ids.length ? "ready" : "error", error: errorMessage(error) });
      }
    },

    loadMore: async (key, fetchPage, keep) => {
      const current = get().lists[key];
      if (!current?.nextCursor || current.loadingMore || current.status !== "ready") return;
      const request = latestRequest.get(key);
      patch(key, { loadingMore: true, error: null });
      try {
        const page = await fetchPage(current.nextCursor);
        if (latestRequest.get(key) !== request) return;
        keep(page.items);
        const ids = get().lists[key]?.ids ?? [];
        const seen = new Set(ids);
        patch(key, {
          ids: [...ids, ...page.items.map((item) => item.id).filter((id) => !seen.has(id))],
          nextCursor: page.nextCursor,
          loadingMore: false,
        });
      } catch (error) {
        patch(key, { loadingMore: false, error: errorMessage(error) });
      }
    },

    prepend: (key, id) => {
      const current = get().lists[key];
      if (current && current.status === "ready" && !current.ids.includes(id)) patch(key, { ids: [id, ...current.ids] });
    },

    removeFrom: (key, id) => {
      const current = get().lists[key];
      if (current?.ids.includes(id)) patch(key, { ids: current.ids.filter((x) => x !== id) });
    },

    removeId: (id) =>
      set((state) => ({
        lists: Object.fromEntries(
          Object.entries(state.lists).map(([key, entry]) => [key, entry.ids.includes(id) ? { ...entry, ids: entry.ids.filter((x) => x !== id) } : entry]),
        ),
      })),

    reset: () => {
      latestRequest.clear();
      set({ lists: {} });
    },
  };
});

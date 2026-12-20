import { create } from "zustand";

import { errorMessage, services } from "@/services";
import type { Comment } from "@/types";

import { useDeedStore } from "./deedStore";
import type { LoadStatus } from "./types";

interface Thread {
  items: Comment[];
  nextCursor: string | null;
  status: LoadStatus;
  loadingMore: boolean;
  error: string | null;
}

export const EMPTY_THREAD: Thread = { items: [], nextCursor: null, status: "idle", loadingMore: false, error: null };

interface CommentState {
  threads: Record<string, Thread>;
  load: (deedId: string) => Promise<void>;
  loadMore: (deedId: string) => Promise<void>;
  add: (deedId: string, text: string) => Promise<void>;
  remove: (deedId: string, commentId: string) => Promise<void>;
  reset: () => void;
}

/** Comment threads per deed, oldest first. */
export const useCommentStore = create<CommentState>((set, get) => {
  const patch = (deedId: string, next: Partial<Thread>) =>
    set((state) => ({ threads: { ...state.threads, [deedId]: { ...(state.threads[deedId] ?? EMPTY_THREAD), ...next } } }));
  const merge = (existing: Comment[], incoming: Comment[]) => {
    const seen = new Set(existing.map((c) => c.id));
    return [...existing, ...incoming.filter((c) => !seen.has(c.id))];
  };

  return {
    threads: {},

    load: async (deedId) => {
      const current = get().threads[deedId];
      patch(deedId, { status: current?.items.length ? "ready" : "loading", error: null });
      try {
        const page = await services.comments.list(deedId);
        patch(deedId, { items: page.items, nextCursor: page.nextCursor, status: "ready" });
      } catch (error) {
        patch(deedId, { status: current?.items.length ? "ready" : "error", error: errorMessage(error) });
      }
    },

    loadMore: async (deedId) => {
      const current = get().threads[deedId];
      if (!current?.nextCursor || current.loadingMore) return;
      patch(deedId, { loadingMore: true });
      try {
        const page = await services.comments.list(deedId, current.nextCursor);
        patch(deedId, { items: merge(get().threads[deedId]?.items ?? [], page.items), nextCursor: page.nextCursor, loadingMore: false });
      } catch (error) {
        patch(deedId, { loadingMore: false, error: errorMessage(error) });
      }
    },

    add: async (deedId, text) => {
      const comment = await services.comments.add(deedId, text);
      patch(deedId, { items: merge(get().threads[deedId]?.items ?? [], [comment]) });
      useDeedStore.getState().bumpComments(deedId, 1);
    },

    remove: async (deedId, commentId) => {
      await services.comments.remove(commentId);
      patch(deedId, { items: (get().threads[deedId]?.items ?? []).filter((c) => c.id !== commentId) });
      useDeedStore.getState().bumpComments(deedId, -1);
    },

    reset: () => set({ threads: {} }),
  };
});

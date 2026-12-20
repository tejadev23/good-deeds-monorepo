import { create } from "zustand";

import { errorMessage, services } from "@/services";
import type { AppNotification } from "@/types";

import type { LoadStatus } from "./types";

interface NotificationState {
  items: AppNotification[];
  nextCursor: string | null;
  status: LoadStatus;
  loadingMore: boolean;
  error: string | null;
  unread: number;
  load: () => Promise<void>;
  loadMore: () => Promise<void>;
  refreshUnread: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  reset: () => void;
}

const INITIAL = { items: [], nextCursor: null, status: "idle" as LoadStatus, loadingMore: false, error: null, unread: 0 };

export const useNotificationStore = create<NotificationState>((set, get) => ({
  ...INITIAL,

  load: async () => {
    set({ status: get().items.length ? "ready" : "loading", error: null });
    try {
      const [page, unread] = await Promise.all([services.notifications.list(), services.notifications.unreadCount()]);
      set({ items: page.items, nextCursor: page.nextCursor, unread, status: "ready" });
    } catch (error) {
      set({ status: get().items.length ? "ready" : "error", error: errorMessage(error) });
    }
  },

  loadMore: async () => {
    const { nextCursor, loadingMore } = get();
    if (!nextCursor || loadingMore) return;
    set({ loadingMore: true });
    try {
      const page = await services.notifications.list(nextCursor);
      const seen = new Set(get().items.map((n) => n.id));
      set({ items: [...get().items, ...page.items.filter((n) => !seen.has(n.id))], nextCursor: page.nextCursor, loadingMore: false });
    } catch (error) {
      set({ loadingMore: false, error: errorMessage(error) });
    }
  },

  refreshUnread: async () => {
    try {
      set({ unread: await services.notifications.unreadCount() });
    } catch {
      // The badge just keeps its last value; the page shows real errors.
    }
  },

  markRead: async (id) => {
    const target = get().items.find((n) => n.id === id);
    if (!target || target.read) return;
    set({ items: get().items.map((n) => (n.id === id ? { ...n, read: true } : n)), unread: Math.max(0, get().unread - 1) });
    await services.notifications.markRead(id);
  },

  markAllRead: async () => {
    const before = { items: get().items, unread: get().unread };
    set({ items: get().items.map((n) => ({ ...n, read: true })), unread: 0 });
    try {
      await services.notifications.markAllRead();
    } catch (error) {
      set(before);
      throw error;
    }
  },

  reset: () => set(INITIAL),
}));

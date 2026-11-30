"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";

import { errorMessage } from "@/services";
import { useNotificationStore } from "@/store/notificationStore";
import type { AppNotification } from "@/types";

export type NotificationFilter = "all" | "unread" | "LIKE" | "COMMENT" | "FOLLOW";

const UNREAD_POLL_MS = 60_000;

export function useUnreadCount(): number {
  return useNotificationStore((s) => s.unread);
}

/** Keeps the nav badge fresh: on load, every minute while the tab is visible, and on focus. */
export function useUnreadPolling() {
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void useNotificationStore.getState().refreshUnread();
    };
    refresh();
    const timer = window.setInterval(refresh, UNREAD_POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
}

export function useNotificationsView(filter: NotificationFilter) {
  const store = useNotificationStore(
    useShallow((s) => ({
      items: s.items,
      status: s.status,
      error: s.error,
      unread: s.unread,
      hasMore: s.nextCursor !== null,
      loadingMore: s.loadingMore,
      load: s.load,
      loadMore: s.loadMore,
      markRead: s.markRead,
      markAllRead: s.markAllRead,
    })),
  );

  const [markingAll, setMarkingAll] = useState(false);

  // Refresh on every visit.
  useEffect(() => {
    void useNotificationStore.getState().load();
  }, []);

  const items = useMemo(() => {
    if (filter === "all") return store.items;
    if (filter === "unread") return store.items.filter((n) => !n.read);
    return store.items.filter((n) => n.type === filter);
  }, [store.items, filter]);

  const markEverythingRead = async () => {
    setMarkingAll(true);
    try {
      await store.markAllRead();
      toast.success("You're all caught up");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setMarkingAll(false);
    }
  };

  const open = (n: AppNotification) => {
    if (!n.read) store.markRead(n.id).catch(() => undefined);
  };

  return { ...store, items, open, markingAll, markEverythingRead };
}

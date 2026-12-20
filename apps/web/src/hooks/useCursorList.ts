"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";

import { useDeedStore } from "@/store/deedStore";
import { EMPTY_LIST, useListStore, type PageFetcher } from "@/store/listStore";
import { useUserStore } from "@/store/userStore";
import type { Deed, UserSummary } from "@/types";

/**
 * Loads a cached, cursor-paginated list. `key` identifies the list (null =
 * don't load yet); `fetchPage` and `keep` may change every render.
 */
export function useCursorList<T extends { id: string }>(key: string | null, fetchPage: PageFetcher<T>, keep: (items: T[]) => void) {
  const entry = useListStore((s) => (key ? s.lists[key] : undefined)) ?? EMPTY_LIST;
  const latest = useRef({ fetchPage, keep });
  useEffect(() => {
    latest.current = { fetchPage, keep };
  });

  const run = useCallback(
    (force: boolean) => {
      if (!key) return;
      void useListStore.getState().load(key, (cursor) => latest.current.fetchPage(cursor), (items) => latest.current.keep(items), force);
    },
    [key],
  );

  useEffect(() => run(false), [run]);

  const loadMore = useCallback(() => {
    if (key) void useListStore.getState().loadMore(key, (cursor) => latest.current.fetchPage(cursor), (items) => latest.current.keep(items));
  }, [key]);

  return {
    ids: entry.ids,
    status: entry.status,
    error: entry.error,
    hasMore: entry.nextCursor !== null,
    loadingMore: entry.loadingMore,
    loadMore,
    refresh: useCallback(() => run(true), [run]),
  };
}

export type CursorList = ReturnType<typeof useCursorList>;

export function useDeedList(key: string | null, fetchPage: PageFetcher<Deed>) {
  const list = useCursorList(key, fetchPage, useDeedStore.getState().keep);
  const byId = useDeedStore((s) => s.byId);
  const deeds = useMemo(() => list.ids.map((id) => byId[id]).filter((deed): deed is Deed => deed !== undefined), [list.ids, byId]);
  return { ...list, deeds };
}

export function usePeopleList(key: string | null, fetchPage: PageFetcher<UserSummary>) {
  const list = useCursorList(key, fetchPage, useUserStore.getState().keep);
  const byId = useUserStore((s) => s.byId);
  const people = useMemo(() => list.ids.map((id) => byId[id]).filter((p): p is UserSummary => p !== undefined), [list.ids, byId]);
  return { ...list, people };
}

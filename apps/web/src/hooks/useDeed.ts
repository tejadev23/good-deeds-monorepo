"use client";

import { useCallback, useEffect } from "react";

import { services } from "@/services";
import { useDeedStore } from "@/store/deedStore";
import { LIST_KEYS } from "@/store/listKeys";

import { useDeedList } from "./useCursorList";

/** One deed for the detail page, from cache first and refreshed from the API. */
export function useDeed(id: string | null) {
  const deed = useDeedStore((s) => (id ? s.byId[id] : undefined));
  const status = useDeedStore((s) => (id ? (s.detail[id] ?? "idle") : "missing"));
  const retry = useCallback(() => {
    if (id) void useDeedStore.getState().fetch(id);
  }, [id]);

  useEffect(retry, [retry]);

  return { deed, status, retry };
}

/** Deeds this one inspired. */
export function useRipples(deedId: string) {
  return useDeedList(LIST_KEYS.ripples(deedId), (cursor) => services.deeds.ripples(deedId, cursor));
}

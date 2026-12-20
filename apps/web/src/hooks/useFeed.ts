"use client";

import { useShallow } from "zustand/react/shallow";

import { services } from "@/services";
import { useFeedStore } from "@/store/feedStore";
import { LIST_KEYS } from "@/store/listKeys";

import { useDeedList } from "./useCursorList";

/** The community feed (All / Following, optional category), loaded a page at a time. */
export function useFeed() {
  const filters = useFeedStore(
    useShallow((s) => ({ category: s.category, scope: s.scope, setCategory: s.setCategory, setScope: s.setScope })),
  );
  const { scope, category } = filters;
  const list = useDeedList(LIST_KEYS.feed(scope, category), (cursor) =>
    services.deeds.list({ scope, category: category === "all" ? undefined : category }, cursor),
  );
  return { ...list, filters, isFiltered: category !== "all" };
}

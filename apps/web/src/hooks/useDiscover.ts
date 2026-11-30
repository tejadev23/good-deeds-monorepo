"use client";

import { useEffect, useState } from "react";
import { useShallow } from "zustand/react/shallow";

import { services } from "@/services";
import { LIST_KEYS } from "@/store/listKeys";
import { useUserStore } from "@/store/userStore";

import { useDeedList, usePeopleList } from "./useCursorList";

const SEARCH_DELAY_MS = 300;

function useDebounced(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** People to follow (shared by Discover and the side rail). */
export function useSuggestions() {
  const suggestions = useUserStore(useShallow((s) => ({ people: s.suggested, status: s.suggestedStatus })));
  useEffect(() => {
    void useUserStore.getState().loadSuggested();
  }, []);
  return suggestions;
}

/** Discover: suggested people and trending deeds, or search results while typing. */
export function useDiscover(search: string) {
  const query = useDebounced(search.trim().replace(/^@/, ""), SEARCH_DELAY_MS);
  const searching = query.length > 0;

  const suggestions = useSuggestions();
  const trending = useDeedList(LIST_KEYS.trending, (cursor) => services.deeds.list({ sort: "trending" }, cursor));
  const people = usePeopleList(searching ? LIST_KEYS.peopleSearch(query) : null, (cursor) => services.users.search(query, cursor));
  const deeds = useDeedList(searching ? LIST_KEYS.deedSearch(query) : null, (cursor) => services.deeds.list({ q: query }, cursor));

  return { query, searching, pending: search.trim().replace(/^@/, "") !== query, suggestions, trending, people, deeds };
}

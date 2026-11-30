"use client";

import { services } from "@/services";
import { LIST_KEYS } from "@/store/listKeys";

import { useDeedList } from "./useCursorList";

export function useSaved() {
  return useDeedList(LIST_KEYS.saved, (cursor) => services.me.saved(cursor));
}

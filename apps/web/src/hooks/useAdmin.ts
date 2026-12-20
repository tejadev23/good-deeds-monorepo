"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useShallow } from "zustand/react/shallow";

import { ROUTES } from "@/config/routes";
import { services } from "@/services";
import { useAdminStore } from "@/store/adminStore";
import { LIST_KEYS } from "@/store/listKeys";
import type { AdminAction } from "@/types";

import { useCursorList } from "./useCursorList";
import { useMe } from "./useSession";

/** True for admins. Use it to show admin-only entry points. */
export function useIsAdmin(): boolean {
  return useMe()?.role === "ADMIN";
}

/** Below the member guard: sends non-admins back to the feed. */
export function useAdminGuard() {
  const router = useRouter();
  const isAdmin = useIsAdmin();
  useEffect(() => {
    if (!isAdmin) router.replace(ROUTES.feed);
  }, [isAdmin, router]);
  return isAdmin;
}

/** Overview numbers, refreshed on every visit. */
export function useAdminOverview() {
  const state = useAdminStore(useShallow((s) => ({ overview: s.overview, status: s.overviewStatus, error: s.overviewError })));
  useEffect(() => {
    void useAdminStore.getState().loadOverview();
  }, []);
  return { ...state, reload: () => void useAdminStore.getState().loadOverview() };
}

/** The admin action log, newest first, refreshed on every visit. */
export function useAdminActivity() {
  const list = useCursorList(LIST_KEYS.adminActions, (cursor) => services.admin.actions(cursor), useAdminStore.getState().keepActions);
  const byId = useAdminStore((s) => s.actions);
  const { refresh } = list;
  useEffect(() => refresh(), [refresh]);
  const actions = useMemo(() => list.ids.map((id) => byId[id]).filter((a): a is AdminAction => a !== undefined), [list.ids, byId]);
  return { ...list, actions };
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { userActionCopy, type UserAdminAction } from "@/lib/admin-text";
import { errorMessage, services, type AdminUserFilters } from "@/services";
import { useAdminStore } from "@/store/adminStore";
import { LIST_KEYS } from "@/store/listKeys";
import type { AdminUser } from "@/types";

import { useCursorList } from "./useCursorList";

const SEARCH_DELAY_MS = 300;

const PATCHES: Record<UserAdminAction, Partial<AdminUser>> = {
  grant: { role: "ADMIN" },
  revoke: { role: "USER" },
  suspend: { status: "SUSPENDED" },
  unsuspend: { status: "ACTIVE" },
};

const DONE: Record<UserAdminAction, string> = {
  grant: "is now an admin",
  revoke: "is no longer an admin",
  suspend: "has been suspended",
  unsuspend: "has been restored",
};

function runAction(action: UserAdminAction, userId: string) {
  const calls: Record<UserAdminAction, () => Promise<void>> = {
    grant: () => services.admin.setAdmin(userId, true),
    revoke: () => services.admin.setAdmin(userId, false),
    suspend: () => services.admin.setSuspended(userId, true),
    unsuspend: () => services.admin.setSuspended(userId, false),
  };
  return calls[action]();
}

/** The admin users list with search and filters (search is debounced). */
export function useAdminUsers(filters: Omit<AdminUserFilters, "q">, query: string) {
  const [q, setQ] = useState(query.trim());
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(query.trim()), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [query]);

  const all = useMemo(() => ({ ...filters, q: q || undefined }), [filters, q]);
  const key = LIST_KEYS.adminUsers(JSON.stringify(all));
  const list = useCursorList(key, (cursor) => services.admin.users(all, cursor), useAdminStore.getState().keepUsers);
  const byId = useAdminStore((s) => s.users);
  const users = useMemo(() => list.ids.map((id) => byId[id]).filter((u): u is AdminUser => u !== undefined), [list.ids, byId]);
  return { ...list, users };
}

/** Confirm-then-run for role and suspension changes. */
export function useAdminUserAction() {
  const [pending, setPending] = useState<{ action: UserAdminAction; user: AdminUser } | null>(null);
  const [running, setRunning] = useState(false);

  const confirm = async () => {
    if (!pending) return;
    const { action, user } = pending;
    setRunning(true);
    try {
      await runAction(action, user.id);
      useAdminStore.getState().patchUser(user.id, PATCHES[action]);
      toast.success(`${user.name} ${DONE[action]}`);
      setPending(null);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setRunning(false);
    }
  };

  return {
    request: (action: UserAdminAction, user: AdminUser) => setPending({ action, user }),
    cancel: () => {
      if (!running) setPending(null);
    },
    confirm,
    running,
    copy: pending ? userActionCopy(pending.action, pending.user) : null,
  };
}

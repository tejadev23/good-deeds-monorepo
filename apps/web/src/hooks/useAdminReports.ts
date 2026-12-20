"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import type { ResolveReportAction } from "@repo/shared";
import { resolutionCopy } from "@/lib/admin-text";
import { errorMessage, services } from "@/services";
import { useAdminStore } from "@/store/adminStore";
import { LIST_KEYS } from "@/store/listKeys";
import type { AdminReport } from "@/types";

import { useCursorList } from "./useCursorList";

/** Open reports (refreshed on every visit) and confirm-then-resolve. */
export function useAdminReports() {
  const list = useCursorList(LIST_KEYS.adminReports, (cursor) => services.admin.reports(cursor), useAdminStore.getState().keepReports);
  const byId = useAdminStore((s) => s.reports);
  const { refresh } = list;
  useEffect(() => refresh(), [refresh]);
  const reports = useMemo(() => list.ids.map((id) => byId[id]).filter((r): r is AdminReport => r !== undefined), [list.ids, byId]);

  const [pending, setPending] = useState<{ action: ResolveReportAction; report: AdminReport } | null>(null);
  const [resolving, setResolving] = useState(false);

  const confirm = async () => {
    if (!pending) return;
    setResolving(true);
    try {
      await services.admin.resolveReport(pending.report.id, pending.action);
      useAdminStore.getState().dropReportsAbout(pending.report);
      toast.success("Report resolved");
      setPending(null);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setResolving(false);
    }
  };

  return {
    ...list,
    reports,
    request: (action: ResolveReportAction, report: AdminReport) => setPending({ action, report }),
    cancel: () => {
      if (!resolving) setPending(null);
    },
    confirm,
    resolving,
    copy: pending ? resolutionCopy(pending.action, pending.report) : null,
  };
}

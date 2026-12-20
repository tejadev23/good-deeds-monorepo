"use client";

import { useState } from "react";
import { toast } from "sonner";

import type { ReportInput } from "@repo/shared";
import { errorMessage, services } from "@/services";

export type ReportReason = ReportInput["reason"];

/** Sends a report to the moderators. */
export function useReport(targetType: ReportInput["targetType"], targetId: string) {
  const [sending, setSending] = useState(false);

  const send = async (reason: ReportReason, details: string) => {
    setSending(true);
    try {
      await services.reports.create({ targetType, targetId, reason, details: details.trim() || undefined });
      toast.success("Thanks for letting us know", { description: "Our moderators will take a look." });
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      setSending(false);
    }
  };

  return { sending, send };
}

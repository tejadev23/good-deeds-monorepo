import type { AdminActionType, ResolveReportAction } from "@repo/shared";

import type { AdminAction, AdminReport, AdminUser } from "@/types";

export type UserAdminAction = "grant" | "revoke" | "suspend" | "unsuspend";

interface ConfirmCopy {
  title: string;
  description: string;
  confirmLabel: string;
  destructive: boolean;
}

const handle = (user: Pick<AdminUser, "name" | "username">) => (user.username ? `${user.name} (@${user.username})` : user.name);

/** What to ask before changing someone's role or status. */
export function userActionCopy(action: UserAdminAction, user: AdminUser): ConfirmCopy {
  const who = handle(user);
  const copy: Record<UserAdminAction, ConfirmCopy> = {
    grant: {
      title: "Make admin?",
      description: `${who} will be able to see the admin area, change roles, suspend people and resolve reports.`,
      confirmLabel: "Make admin",
      destructive: false,
    },
    revoke: {
      title: "Remove admin?",
      description: `${who} will lose access to the admin area.`,
      confirmLabel: "Remove admin",
      destructive: true,
    },
    suspend: {
      title: "Suspend this person?",
      description: `${who} will be locked out and their deeds and comments hidden until you restore them.`,
      confirmLabel: "Suspend",
      destructive: true,
    },
    unsuspend: {
      title: "Restore this person?",
      description: `${who} will be able to sign in again and their deeds will be visible.`,
      confirmLabel: "Restore",
      destructive: false,
    },
  };
  return copy[action];
}

export const RESOLUTION_LABELS: Record<ResolveReportAction, string> = {
  dismiss: "Dismiss",
  hide_deed: "Hide deed",
  remove_comment: "Remove comment",
  suspend_user: "Suspend person",
};

/** Which resolutions make sense for a report's target. Dismiss always does. */
export function resolutionsFor(report: AdminReport): ResolveReportAction[] {
  const byTarget: Record<AdminReport["targetType"], ResolveReportAction[]> = {
    DEED: ["hide_deed"],
    COMMENT: ["remove_comment"],
    USER: ["suspend_user"],
    HELP_REQUEST: [],
  };
  return report.target && !report.target.removed ? [...byTarget[report.targetType], "dismiss"] : ["dismiss"];
}

export function resolutionCopy(action: ResolveReportAction, report: AdminReport): ConfirmCopy {
  const what = report.target?.label ? `"${report.target.label}"` : "this item";
  const copy: Record<ResolveReportAction, ConfirmCopy> = {
    dismiss: { title: "Dismiss report?", description: `Nothing happens to ${what}; every open report about it is closed.`, confirmLabel: "Dismiss", destructive: false },
    hide_deed: { title: "Hide this deed?", description: `${what} disappears for everyone except its author.`, confirmLabel: "Hide deed", destructive: true },
    remove_comment: { title: "Remove this comment?", description: `${what} is removed for everyone.`, confirmLabel: "Remove comment", destructive: true },
    suspend_user: { title: "Suspend this person?", description: `${what} is locked out and their content hidden.`, confirmLabel: "Suspend", destructive: true },
  };
  return copy[action];
}

export const REPORT_REASON_LABELS: Record<AdminReport["reason"], string> = {
  SPAM: "Spam",
  FAKE: "Fake",
  SELF_PROMOTION: "Self-promotion",
  INAPPROPRIATE: "Inappropriate",
  HARASSMENT: "Harassment",
  OTHER: "Other",
};

const ACTION_VERBS: Record<AdminActionType, string> = {
  GRANT_ADMIN: "gave admin to",
  REVOKE_ADMIN: "removed admin from",
  SUSPEND_USER: "suspended",
  UNSUSPEND_USER: "restored",
  RESOLVE_REPORT: "resolved a report",
  DELETE_DEED: "deleted a deed",
  DELETE_COMMENT: "deleted a comment",
  CREATE_TEAM_ACCOUNT: "created the team account",
  ACT_AS: "acted as",
};

const RESOLUTION_PAST: Record<string, string> = {
  dismiss: "dismissed",
  hide_deed: "deed hidden",
  remove_comment: "comment removed",
  suspend_user: "person suspended",
};

/** One line describing a logged action, without the actor (shown separately). */
export function actionSummary(action: AdminAction): string {
  const verb = ACTION_VERBS[action.action];
  const details = action.details;
  // The log keeps the username, so entries still make sense once an account is gone.
  const username = action.targetUser?.username ?? details.username;
  const target = typeof username === "string" ? ` @${username}` : "";
  const extras: Partial<Record<AdminActionType, string>> = {
    RESOLVE_REPORT: typeof details.resolution === "string" ? ` (${RESOLUTION_PAST[details.resolution] ?? details.resolution})` : "",
    DELETE_DEED: typeof details.title === "string" ? `: "${details.title}"` : "",
    DELETE_COMMENT: typeof details.text === "string" ? `: "${details.text}"` : "",
    ACT_AS: typeof details.method === "string" ? ` — ${details.method} ${String(details.path ?? "")}` : "",
  };
  return `${verb}${target}${extras[action.action] ?? ""}`;
}

import { ROUTES } from "@/config/routes";
import type { AppNotification } from "@/types";

export type NotificationType = AppNotification["type"];

export interface NotificationView {
  lead: string;
  body: string;
  quote?: string;
  href: string;
}

const deedHref = (n: AppNotification, hash = "") => (n.deedId ? `${ROUTES.deed(n.deedId)}${hash}` : ROUTES.feed);
const actorHref = (n: AppNotification) => (n.actor ? ROUTES.profile(n.actor.username) : ROUTES.discover);

/** Copy and destination per type. Phase 3 types (help, challenges, milestones) fall back to their message. */
const DESCRIBE: Partial<Record<NotificationType, (n: AppNotification) => Omit<NotificationView, "lead">>> = {
  LIKE: (n) => ({ body: "appreciated your deed", href: deedHref(n) }),
  COMMENT: (n) => ({ body: "commented on your deed", quote: n.message ?? undefined, href: deedHref(n, "#comments") }),
  FOLLOW: (n) => ({ body: "started following you", href: actorHref(n) }),
  RIPPLE: (n) => ({ body: "was inspired by your deed and shared their own", href: deedHref(n) }),
  CONFIRMATION: (n) => ({ body: "confirmed they were there for your deed", href: deedHref(n) }),
  VOUCH: (n) => ({ body: "vouched that you do real good", href: actorHref(n) }),
};

/** Turns a notification into display copy and a destination link. */
export function describeNotification(n: AppNotification): NotificationView {
  const lead = n.actor?.name ?? "Good Deeds";
  const describe = DESCRIBE[n.type];
  return describe ? { lead, ...describe(n) } : { lead, body: n.message ?? "", href: deedHref(n) };
}

export function notificationGroup(createdAt: string): "Today" | "This week" | "Earlier" {
  const age = Date.now() - new Date(createdAt).getTime();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  if (new Date(createdAt) >= startOfToday) return "Today";
  if (age < 7 * 24 * 60 * 60 * 1000) return "This week";
  return "Earlier";
}

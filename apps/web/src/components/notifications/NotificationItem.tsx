"use client";

import Link from "next/link";
import {
  ChatRoundLineLinear,
  CheckCircleLinear,
  HandHeartLinear,
  HeartLinear,
  StarRingsLinear,
  StarShineLinear,
  UserPlusRoundedLinear,
} from "solar-icon-set";

import { TeamBadge } from "@/components/common/TeamBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { formatRelativeTime } from "@/lib/format";
import { describeNotification, type NotificationType } from "@/lib/notification-text";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/types";

type TypeIcon = { icon: typeof HeartLinear; className: string };

const TYPE_ICON: Partial<Record<NotificationType, TypeIcon>> = {
  LIKE: { icon: HeartLinear, className: "bg-heart text-primary-foreground" },
  COMMENT: { icon: ChatRoundLineLinear, className: "bg-cat-education text-primary-foreground" },
  FOLLOW: { icon: UserPlusRoundedLinear, className: "bg-primary text-primary-foreground" },
  RIPPLE: { icon: StarRingsLinear, className: "bg-cat-community text-primary-foreground" },
  CONFIRMATION: { icon: CheckCircleLinear, className: "bg-primary text-primary-foreground" },
  VOUCH: { icon: HandHeartLinear, className: "bg-cat-humanity text-primary-foreground" },
};
const FALLBACK_ICON: TypeIcon = { icon: StarShineLinear, className: "bg-sun text-primary-foreground" };

function ActorAvatar({ notification }: { notification: AppNotification }) {
  if (notification.actor) return <UserAvatar user={notification.actor} size="md" />;
  return (
    <span className="flex size-11 items-center justify-center rounded-full bg-sun-subtle text-sun">
      <StarShineLinear size={22} />
    </span>
  );
}

export function NotificationItem({ notification, onOpen }: { notification: AppNotification; onOpen: () => void }) {
  const view = describeNotification(notification);
  const { icon: Icon, className } = TYPE_ICON[notification.type] ?? FALLBACK_ICON;

  return (
    <li className="relative">
      <Link
        href={view.href}
        onClick={onOpen}
        className={cn(
          "flex items-start gap-3 rounded-2xl p-3 pr-4 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-4",
          !notification.read && "bg-sage-subtle",
        )}
      >
        <div className="relative shrink-0">
          <ActorAvatar notification={notification} />
          <span className={cn("absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full ring-2 ring-card", className)}>
            <Icon size={11} />
          </span>
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm leading-snug">
            <span className="font-semibold">{view.lead}</span>
            {notification.actor?.isTeam && <TeamBadge className="ml-1.5 align-middle" />} {view.body}
          </p>
          {view.quote && <p className="line-clamp-2 rounded-xl border-l-2 border-sage bg-card/70 px-3 py-1.5 text-sm text-foreground/80">{view.quote}</p>}
          <p className="text-xs text-muted-foreground">{formatRelativeTime(notification.createdAt)}</p>
        </div>
        {!notification.read && <span className="absolute left-1.5 top-1/2 size-2 -translate-y-1/2 rounded-full bg-primary" aria-label="Unread" />}
      </Link>
    </li>
  );
}

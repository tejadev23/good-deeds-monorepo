"use client";

import { BellOffLinear } from "solar-icon-set";

import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { notificationGroup } from "@/lib/notification-text";
import type { AppNotification } from "@/types";

import { NotificationItem } from "./NotificationItem";

function NotificationSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading notifications">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 p-3">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

type Props = { items: AppNotification[]; loading: boolean; emptyTitle: string; onOpen: (n: AppNotification) => void };

export function NotificationList({ items, loading, emptyTitle, onOpen }: Props) {
  if (loading) return <NotificationSkeleton />;
  if (items.length === 0) {
    return (
      <EmptyState
        icon={BellOffLinear}
        title={emptyTitle}
        description="When people appreciate your deeds, comment or follow you, you'll see it here."
        className="border-none"
      />
    );
  }

  const groups = (["Today", "This week", "Earlier"] as const)
    .map((label) => ({ label, items: items.filter((n) => notificationGroup(n.createdAt) === label) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.label} aria-label={group.label} className="space-y-1">
          <h2 className="px-3 font-sans text-xs font-semibold uppercase tracking-wider text-muted-foreground">{group.label}</h2>
          <ul className="space-y-1">
            {group.items.map((n) => (
              <NotificationItem key={n.id} notification={n} onOpen={() => onOpen(n)} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

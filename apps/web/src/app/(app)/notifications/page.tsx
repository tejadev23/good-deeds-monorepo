"use client";

import { useState } from "react";
import { CheckReadLinear } from "solar-icon-set";

import { ErrorState } from "@/components/common/ErrorState";
import { LoadMore } from "@/components/common/LoadMore";
import { PageHeader } from "@/components/common/PageHeader";
import { NotificationList } from "@/components/notifications/NotificationList";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNotificationsView, type NotificationFilter } from "@/hooks/useNotificationsView";
import { pluralize } from "@/lib/format";

const FILTERS: { value: NotificationFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "LIKE", label: "Likes" },
  { value: "COMMENT", label: "Comments" },
  { value: "FOLLOW", label: "Follows" },
];

export default function NotificationsPage() {
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const view = useNotificationsView(filter);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        description={view.unread > 0 ? `You have ${pluralize(view.unread, "new update")}.` : "You're all caught up."}
        actions={
          <Button variant="outline" size="sm" onClick={() => void view.markEverythingRead()} disabled={view.unread === 0} loading={view.markingAll}>
            {!view.markingAll && <CheckReadLinear size={18} />} Mark all read
          </Button>
        }
      />
      <Tabs value={filter} onValueChange={(v) => setFilter(v as NotificationFilter)}>
        <div className="-mx-4 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
          <TabsList>
            {FILTERS.map((f) => (
              <TabsTrigger key={f.value} value={f.value}>
                {f.label}
                {f.value === "unread" && view.unread > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{view.unread}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>
      {view.status === "error" ? (
        <ErrorState message={view.error ?? undefined} onRetry={() => void view.load()} />
      ) : (
        <Card className="p-2">
          <NotificationList
            items={view.items}
            loading={view.status === "loading" || view.status === "idle"}
            emptyTitle={filter === "all" ? "No notifications yet" : "Nothing here"}
            onOpen={view.open}
          />
          <LoadMore hasMore={view.hasMore} loadingMore={view.loadingMore} error={view.error} onLoadMore={() => void view.loadMore()} version={view.items.length} />
        </Card>
      )}
    </div>
  );
}

"use client";

import { HistoryLinear } from "solar-icon-set";

import { AdminActionRow } from "@/components/admin/AdminActionRow";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadMore } from "@/components/common/LoadMore";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminActivity } from "@/hooks/useAdmin";

export default function AdminActivityPage() {
  const view = useAdminActivity();

  return (
    <div className="space-y-3">
      {view.status === "error" && <ErrorState message={view.error ?? undefined} onRetry={view.refresh} />}
      {view.status === "loading" && <Skeleton className="h-64 w-full rounded-2xl" />}
      {view.status === "ready" && view.actions.length === 0 && (
        <EmptyState icon={HistoryLinear} title="Nothing logged yet" description="Every admin action — roles, suspensions, reports, deletions — is recorded here." />
      )}
      {view.actions.length > 0 && (
        <Card className="divide-y divide-border/60 p-1">
          {view.actions.map((action) => (
            <AdminActionRow key={action.id} action={action} />
          ))}
          <LoadMore hasMore={view.hasMore} loadingMore={view.loadingMore} error={view.error} onLoadMore={view.loadMore} version={view.actions.length} />
        </Card>
      )}
    </div>
  );
}

"use client";

import { ShieldCheckLinear } from "solar-icon-set";

import { AdminReportCard } from "@/components/admin/AdminReportCard";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadMore } from "@/components/common/LoadMore";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminReports } from "@/hooks/useAdminReports";

export default function AdminReportsPage() {
  const view = useAdminReports();

  return (
    <div className="space-y-3">
      {view.status === "error" && <ErrorState message={view.error ?? undefined} onRetry={view.refresh} />}
      {view.status === "loading" && <Skeleton className="h-48 w-full rounded-2xl" />}
      {view.status === "ready" && view.reports.length === 0 && (
        <EmptyState icon={ShieldCheckLinear} title="No open reports" description="When someone flags a deed, comment or person, it shows up here." />
      )}
      {view.reports.map((report) => (
        <AdminReportCard key={report.id} report={report} onResolve={view.request} />
      ))}
      <LoadMore hasMore={view.hasMore} loadingMore={view.loadingMore} error={view.error} onLoadMore={view.loadMore} version={view.reports.length} />
      {view.copy && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && view.cancel()}
          title={view.copy.title}
          description={view.copy.description}
          confirmLabel={view.copy.confirmLabel}
          destructive={view.copy.destructive}
          loading={view.resolving}
          onConfirm={() => void view.confirm()}
        />
      )}
    </div>
  );
}

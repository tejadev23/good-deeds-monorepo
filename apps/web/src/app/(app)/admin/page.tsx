"use client";

import { AdminOverviewView } from "@/components/admin/AdminOverviewView";
import { ErrorState } from "@/components/common/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminOverview } from "@/hooks/useAdmin";

export default function AdminOverviewPage() {
  const { overview, status, error, reload } = useAdminOverview();
  if (status === "error") return <ErrorState message={error ?? undefined} onRetry={reload} />;
  if (!overview) return <Skeleton className="h-96 w-full rounded-2xl" />;
  return <AdminOverviewView overview={overview} />;
}

"use client";

import { useMemo, useState } from "react";
import { AddCircleLinear, MagniferLinear } from "solar-icon-set";

import { AdminUserRow } from "@/components/admin/AdminUserRow";
import { AdminUserFilters, type UserFilterValue } from "@/components/admin/AdminUserFilters";
import { CreateTeamAccountDialog } from "@/components/admin/CreateTeamAccountDialog";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadMore } from "@/components/common/LoadMore";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminUserAction, useAdminUsers } from "@/hooks/useAdminUsers";
import { useCreateTeamAccount } from "@/hooks/useCreateTeamAccount";
import { useMe } from "@/hooks/useSession";
import { filtersFor } from "@/lib/admin-filters";

export default function AdminUsersPage() {
  const me = useMe();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<UserFilterValue>("all");
  const filters = useMemo(() => filtersFor(filter), [filter]);
  const list = useAdminUsers(filters, query);
  const action = useAdminUserAction();
  const createTeam = useCreateTeamAccount();

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => createTeam.setOpen(true)}>
          <AddCircleLinear size={18} /> Create team account
        </Button>
      </div>
      <AdminUserFilters query={query} onQueryChange={setQuery} filter={filter} onFilterChange={setFilter} />
      {list.status === "error" && <ErrorState message={list.error ?? undefined} onRetry={list.refresh} />}
      {list.status === "loading" && <Skeleton className="h-64 w-full rounded-2xl" />}
      {list.status === "ready" && list.users.length === 0 && <EmptyState icon={MagniferLinear} title="Nobody matches" description="Try another name, username or filter." />}
      {list.users.length > 0 && (
        <Card className="divide-y divide-border/60 p-1">
          {list.users.map((user) => (
            <AdminUserRow key={user.id} user={user} isSelf={user.id === me?.id} onAction={action.request} />
          ))}
          <LoadMore hasMore={list.hasMore} loadingMore={list.loadingMore} error={list.error} onLoadMore={list.loadMore} version={list.users.length} />
        </Card>
      )}
      <CreateTeamAccountDialog form={createTeam} />
      {action.copy && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && action.cancel()}
          title={action.copy.title}
          description={action.copy.description}
          confirmLabel={action.copy.confirmLabel}
          destructive={action.copy.destructive}
          loading={action.running}
          onConfirm={() => void action.confirm()}
        />
      )}
    </div>
  );
}

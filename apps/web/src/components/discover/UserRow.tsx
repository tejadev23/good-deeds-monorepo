import type { ReactNode } from "react";
import Link from "next/link";

import { TeamBadge } from "@/components/common/TeamBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { ROUTES } from "@/config/routes";
import type { UserSummary } from "@/types";

export function UserRow({ user, subtitle, action }: { user: UserSummary; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <UserAvatar user={user} size="md" linked />
      <Link href={ROUTES.profile(user.username)} className="min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <span className="truncate hover:underline">{user.name}</span>
          {user.isTeam && <TeamBadge />}
        </p>
        <p className="truncate text-xs text-muted-foreground">{subtitle ?? `@${user.username}`}</p>
      </Link>
      {action}
    </div>
  );
}

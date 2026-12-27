"use client";

import Link from "next/link";
import { MenuDotsLinear, ShieldMinusLinear, ShieldPlusLinear, UserBlockLinear, UserCheckLinear, UserRoundedLinear } from "solar-icon-set";

import { TeamBadge } from "@/components/common/TeamBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ROUTES } from "@/config/routes";
import type { UserAdminAction } from "@/lib/admin-text";
import { formatDate, pluralize } from "@/lib/format";
import type { AdminUser } from "@/types";

type AdminUserRowProps = { user: AdminUser; isSelf: boolean; onAction: (action: UserAdminAction, user: AdminUser) => void };

export function AdminUserRow({ user, isSelf, onAction }: AdminUserRowProps) {
  return (
    <div className="flex items-center gap-3 px-3 py-3">
      <UserAvatar user={user} size="md" linked={user.onboarded} />
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-sm font-semibold">{user.name}</span>
          {user.isTeam && <TeamBadge />}
          {user.role === "ADMIN" && <Badge variant="sun">Admin</Badge>}
          {user.status === "SUSPENDED" && <Badge variant="muted">Suspended</Badge>}
          {isSelf && <Badge variant="outline">You</Badge>}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {user.onboarded ? `@${user.username}` : "Hasn't finished signing up"} · joined {formatDate(user.joinedAt)} · {pluralize(user.deedCount, "deed")}
        </p>
      </div>
      {!isSelf && <AdminUserMenu user={user} onAction={onAction} />}
    </div>
  );
}

function AdminUserMenu({ user, onAction }: Omit<AdminUserRowProps, "isSelf">) {
  const isAdmin = user.role === "ADMIN";
  const suspended = user.status === "SUSPENDED";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="subtle" size="icon-sm" aria-label={`Actions for ${user.name}`}>
          <MenuDotsLinear size={18} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {user.onboarded && (
          <DropdownMenuItem asChild>
            <Link href={ROUTES.profile(user.username)}>
              <UserRoundedLinear size={18} /> View profile
            </Link>
          </DropdownMenuItem>
        )}
        {!user.isTeam && !suspended && (
          <DropdownMenuItem onSelect={() => onAction(isAdmin ? "revoke" : "grant", user)}>
            {isAdmin ? <ShieldMinusLinear size={18} /> : <ShieldPlusLinear size={18} />} {isAdmin ? "Remove admin" : "Make admin"}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        {suspended ? (
          <DropdownMenuItem onSelect={() => onAction("unsuspend", user)}>
            <UserCheckLinear size={18} /> Restore account
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem variant="destructive" disabled={isAdmin} onSelect={() => onAction("suspend", user)}>
            <UserBlockLinear size={18} /> {isAdmin ? "Suspend (remove admin first)" : "Suspend"}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

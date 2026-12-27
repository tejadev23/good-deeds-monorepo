"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { BookmarkLinear, Logout3Linear, ShieldUserLinear, UserRoundedLinear } from "solar-icon-set";

import { UserAvatar } from "@/components/common/UserAvatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ROUTES } from "@/config/routes";
import { useIsAdmin } from "@/hooks/useAdmin";
import { useMe, useSignOut } from "@/hooks/useSession";

type AccountMenuProps = { trigger: ReactNode; align?: "start" | "end"; side?: "top" | "bottom" };

export function AccountMenu({ trigger, align = "start", side = "top" }: AccountMenuProps) {
  const user = useMe();
  const { signingOut, signOut } = useSignOut();
  const isAdmin = useIsAdmin();
  if (!user?.username) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className="w-72">
        <div className="flex items-center gap-3 px-3 py-2.5">
          <UserAvatar user={user} size="md" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={ROUTES.profile(user.username)}>
            <UserRoundedLinear size={18} /> View profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={ROUTES.saved}>
            <BookmarkLinear size={18} /> Saved deeds
          </Link>
        </DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem asChild>
            <Link href={ROUTES.admin.overview}>
              <ShieldUserLinear size={18} /> Admin
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={signingOut} onSelect={() => void signOut()}>
          <Logout3Linear size={18} /> {signingOut ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

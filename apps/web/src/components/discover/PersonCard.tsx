import Link from "next/link";

import { TeamBadge } from "@/components/common/TeamBadge";
import { FollowButton } from "@/components/common/FollowButton";
import { UserAvatar } from "@/components/common/UserAvatar";
import { ROUTES } from "@/config/routes";
import { pluralize } from "@/lib/format";
import type { SuggestedUser } from "@/types";

/** A suggested person to follow. */
export function PersonCard({ user }: { user: SuggestedUser }) {
  const note = user.recentDeeds > 0 ? `${pluralize(user.recentDeeds, "deed")} this month` : "New to Good Deeds";
  return (
    <div className="flex h-full flex-col items-center gap-2 rounded-3xl border border-border/80 bg-card p-4 text-center shadow-soft">
      <UserAvatar user={user} size="lg" linked />
      <Link href={ROUTES.profile(user.username)} className="min-w-0 max-w-full hover:underline">
        <p className="truncate font-semibold leading-tight">{user.name}</p>
        {user.isTeam && <TeamBadge className="mx-auto my-0.5" />}
        <p className="truncate text-xs text-muted-foreground">@{user.username}</p>
      </Link>
      <p className="text-xs text-muted-foreground">{note}</p>
      <FollowButton username={user.username} size="sm" className="mt-auto w-full" />
    </div>
  );
}

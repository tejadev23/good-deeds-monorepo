"use client";

import Link from "next/link";
import { StarRingsLinear } from "solar-icon-set";

import { TeamBadge } from "@/components/common/TeamBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/config/routes";
import { useRipples } from "@/hooks/useDeed";
import { formatRelativeTime, pluralize } from "@/lib/format";
import type { Deed } from "@/types";

function RippleRow({ deed }: { deed: Deed }) {
  return (
    <li>
      <Link href={ROUTES.deed(deed.id)} className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-accent">
        <UserAvatar user={deed.author} size="sm" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{deed.title}</span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="truncate">{deed.author.name}</span>
            {deed.author.isTeam && <TeamBadge />}
            <span className="shrink-0">· {formatRelativeTime(deed.createdAt)}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}

/** Deeds this one inspired, and an invitation to add another. */
export function RippleSection({ deed }: { deed: Deed }) {
  const ripples = useRipples(deed.id);
  const count = deed.counts.ripples;

  return (
    <Card id="ripples" className="scroll-mt-24 overflow-hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <StarRingsLinear size={20} className="text-cat-community" /> Ripples
        </CardTitle>
        <CardDescription>
          {count > 0
            ? `This kindness has inspired ${pluralize(count, "more deed")} so far.`
            : "When someone is inspired by this deed and shares their own, it shows up here."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {ripples.deeds.length > 0 && (
          <ul className="space-y-1">
            {ripples.deeds.map((ripple) => (
              <RippleRow key={ripple.id} deed={ripple} />
            ))}
          </ul>
        )}
        {ripples.hasMore && (
          <Button variant="outline" size="sm" onClick={ripples.loadMore} loading={ripples.loadingMore}>
            Show more
          </Button>
        )}
        {!deed.viewer.isAuthor && (
          <div className="flex flex-col items-start gap-3 rounded-2xl bg-cat-community-subtle/60 p-4 sm:flex-row sm:items-center">
            <p className="flex-1 text-sm text-foreground/80">Did this inspire you? Do something similar and keep the ripple going.</p>
            <Button asChild size="sm">
              <Link href={ROUTES.createInspiredBy(deed.id)}>
                <StarRingsLinear size={16} /> This inspired me
              </Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

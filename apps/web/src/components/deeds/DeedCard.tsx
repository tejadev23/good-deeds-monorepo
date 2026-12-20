"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarLinear, MapPointLinear } from "solar-icon-set";

import { TeamBadge } from "@/components/common/TeamBadge";
import { CategoryBadge } from "@/components/common/CategoryBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { InspiredByLine } from "@/components/ripples/InspiredByLine";
import { RippleChip } from "@/components/ripples/RippleChip";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { useDeedActions } from "@/hooks/useDeedActions";
import { formatDate, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Deed } from "@/types";

import { CommentsDialog } from "./CommentsDialog";
import { DeedActions } from "./DeedActions";
import { DeedGallery } from "./DeedGallery";
import { DeedMenu } from "./DeedMenu";
import { WitnessButton } from "./WitnessButton";

type DeedCardProps = {
  deed: Deed;
  /** "detail" shows the full description and leaves comments to the page. */
  variant?: "feed" | "detail";
  onCommentClick?: () => void;
  onDeleted?: () => void;
};

const CLAMP_LENGTH = 220;

function DeedTitle({ deed, variant }: { deed: Deed; variant: "feed" | "detail" }) {
  if (variant === "detail") return <h1 className="text-2xl font-semibold leading-snug text-forest sm:text-3xl">{deed.title}</h1>;
  return (
    <Link href={ROUTES.deed(deed.id)} className="block">
      <h2 className="text-xl font-semibold leading-snug text-forest hover:underline">{deed.title}</h2>
    </Link>
  );
}

export function DeedCard({ deed, variant = "feed", onCommentClick, onDeleted }: DeedCardProps) {
  const actions = useDeedActions(deed);
  const [expanded, setExpanded] = useState(variant === "detail");
  const [commentsOpen, setCommentsOpen] = useState(false);
  const { author } = deed;

  const isLong = deed.description.length > CLAMP_LENGTH;
  const showActivityDate = deed.activityDate !== deed.createdAt.slice(0, 10);

  return (
    <article className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-soft transition-shadow hover:shadow-lift">
      <header className="flex items-start gap-3 p-4 pb-3 sm:p-5 sm:pb-3">
        <UserAvatar user={author} size="md" linked />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5">
            <Link href={ROUTES.profile(author.username)} className="truncate font-semibold hover:underline">
              {author.name}
            </Link>
            {author.isTeam && <TeamBadge />}
            <span className="text-sm text-muted-foreground">· {formatRelativeTime(deed.createdAt)}</span>
          </div>
          <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
            {deed.location && <MapPointLinear size={12} />}
            <span className="truncate">{deed.location || `@${author.username}`}</span>
          </p>
        </div>
        <CategoryBadge category={deed.category} className="hidden sm:inline-flex" />
        <DeedMenu
          deedId={deed.id}
          authorUsername={author.username}
          authorName={author.name}
          isOwner={actions.isOwner}
          deleting={actions.deleting}
          onCopyLink={() => void actions.share()}
          onDelete={async () => {
            const ok = await actions.remove();
            if (ok) onDeleted?.();
            return ok;
          }}
        />
      </header>

      <div className="space-y-3 px-4 sm:px-5">
        <CategoryBadge category={deed.category} className="sm:hidden" />
        {deed.inspiredBy && <InspiredByLine origin={deed.inspiredBy} />}
        <DeedTitle deed={deed} variant={variant} />
        <p className={cn("whitespace-pre-line text-base leading-relaxed text-foreground/85", !expanded && isLong && "line-clamp-3")}>{deed.description}</p>
        {isLong && !expanded && (
          <Button variant="link" size="bare" onClick={() => setExpanded(true)} className="text-sm">
            Read more
          </Button>
        )}
        {showActivityDate && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarLinear size={13} /> Happened on {formatDate(deed.activityDate)}
          </p>
        )}
      </div>

      {deed.images.length > 0 && (
        <div className="px-2 pt-4 sm:px-3">
          <DeedGallery images={deed.images} title={deed.title} />
        </div>
      )}

      <div className="space-y-3 px-4 pb-3 pt-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <RippleChip deedId={deed.id} reach={deed.counts.ripples} />
          {variant === "detail" && !actions.isOwner && (
            <WitnessButton confirmed={deed.viewer.confirmed} count={deed.counts.confirmations} onToggle={() => void actions.toggleConfirm()} />
          )}
          {(variant === "feed" || actions.isOwner) && deed.counts.confirmations > 0 && (
            <span className="text-xs text-muted-foreground">
              {deed.counts.confirmations} {deed.counts.confirmations === 1 ? "person was" : "people were"} there
            </span>
          )}
        </div>
        <div className="-mx-2 border-t border-border/70 pt-2">
          <DeedActions
            likes={deed.counts.likes}
            comments={deed.counts.comments}
            isLiked={deed.viewer.liked}
            isSaved={deed.viewer.saved}
            onLike={() => void actions.toggleLike()}
            onComment={() => (onCommentClick ? onCommentClick() : setCommentsOpen(true))}
            onShare={() => void actions.share()}
            onSave={() => void actions.toggleSave()}
            inspireHref={actions.isOwner ? undefined : ROUTES.createInspiredBy(deed.id)}
          />
        </div>
      </div>

      {!onCommentClick && <CommentsDialog deed={deed} open={commentsOpen} onOpenChange={setCommentsOpen} />}
    </article>
  );
}

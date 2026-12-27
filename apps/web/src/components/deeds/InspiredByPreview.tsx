"use client";

import { CloseCircleLinear, StarRingsLinear } from "solar-icon-set";

import { TeamBadge } from "@/components/common/TeamBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { imageUrl } from "@/lib/cloudinary";
import type { Deed } from "@/types";

export function InspiredByPreview({ deed, onRemove }: { deed: Deed; onRemove: () => void }) {
  const cover = deed.images[0];
  return (
    <div className="flex items-center gap-3 rounded-3xl border border-cat-community/30 bg-cat-community-subtle/60 p-3">
      {cover ? (
        <SmartImage src={imageUrl(cover.url, 160)} alt="" wrapperClassName="size-14 shrink-0 rounded-2xl" />
      ) : (
        <UserAvatar user={deed.author} size="lg" />
      )}
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cat-community">
          <StarRingsLinear size={14} /> Inspired by
        </p>
        <p className="truncate text-sm font-semibold">{deed.title}</p>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="truncate">by {deed.author.name}</span>
          {deed.author.isTeam && <TeamBadge />}
          <span className="truncate">· they&apos;ll be notified when you post</span>
        </p>
      </div>
      <Button type="button" variant="subtle" size="icon-xs" onClick={onRemove} aria-label="Remove inspiration link">
        <CloseCircleLinear size={18} />
      </Button>
    </div>
  );
}

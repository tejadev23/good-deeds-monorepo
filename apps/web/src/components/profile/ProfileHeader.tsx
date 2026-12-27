"use client";

import Link from "next/link";
import { AddCircleLinear, CalendarLinear, MapPointLinear, PenLinear } from "solar-icon-set";

import { TeamBadge } from "@/components/common/TeamBadge";
import { FollowButton } from "@/components/common/FollowButton";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { ROUTES } from "@/config/routes";
import { imageUrl } from "@/lib/cloudinary";
import { formatCompactNumber, formatMonthYear } from "@/lib/format";
import type { Profile } from "@/types";

import { ProfileMenu } from "./ProfileMenu";

type ProfileHeaderProps = {
  profile: Profile;
  onEdit: () => void;
  onShowFollowers: () => void;
  onShowFollowing: () => void;
};

function Stat({ value, label, onClick }: { value: number; label: string; onClick?: () => void }) {
  const content = (
    <>
      <span className="font-display text-xl font-semibold text-forest sm:text-2xl">{formatCompactNumber(value)}</span>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </>
  );
  if (!onClick) return <div className="flex flex-col items-center gap-0.5 px-2 py-2">{content}</div>;
  return (
    <Button variant="ghost" className="h-auto flex-col gap-0.5 rounded-2xl px-2 py-2" onClick={onClick}>
      {content}
    </Button>
  );
}

function OwnActions({ onEdit }: { onEdit: () => void }) {
  return (
    <>
      <Button variant="outline" size="sm" onClick={onEdit}>
        <PenLinear size={16} /> Edit profile
      </Button>
      <Button asChild size="sm">
        <Link href={ROUTES.create}>
          <AddCircleLinear size={18} /> Share a deed
        </Link>
      </Button>
    </>
  );
}

export function ProfileHeader({ profile, onEdit, onShowFollowers, onShowFollowing }: ProfileHeaderProps) {
  const { stats, viewer } = profile;

  return (
    <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-soft">
      <SmartImage src={imageUrl(profile.coverUrl, 1600)} alt="" wrapperClassName="h-36 sm:h-52" />
      <div className="px-5 pb-5 sm:px-7">
        <div className="-mt-14 flex flex-wrap items-end justify-between gap-3 sm:-mt-16">
          <UserAvatar user={profile} size="xl" />
          <div className="flex gap-2 pb-1">
            {viewer.isSelf ? (
              <OwnActions onEdit={onEdit} />
            ) : (
              <>
                <FollowButton username={profile.username} initialFollowing={viewer.following} size="sm" />
                <ProfileMenu profile={profile} />
              </>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-forest sm:text-3xl">{profile.name}</h1>
              {profile.isTeam && <TeamBadge />}
            </div>
            <p className="text-sm text-muted-foreground">@{profile.username}</p>
          </div>
          {profile.bio && <p className="max-w-2xl text-base leading-relaxed text-foreground/85">{profile.bio}</p>}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {profile.location && (
              <span className="flex items-center gap-1.5">
                <MapPointLinear size={16} /> {profile.location}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <CalendarLinear size={16} /> Joined {formatMonthYear(profile.joinedAt)}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 divide-x divide-border/70 rounded-2xl border border-border/70">
          <Stat value={stats.deeds} label="Deeds" />
          <Stat value={stats.likesReceived} label="Appreciation" />
          <Stat value={stats.followers} label="Followers" onClick={onShowFollowers} />
          <Stat value={stats.following} label="Following" onClick={onShowFollowing} />
        </div>
      </div>
    </section>
  );
}

"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GalleryAddLinear, UserCrossRoundedLinear } from "solar-icon-set";

import { BackButton } from "@/components/common/BackButton";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { FeedSkeleton } from "@/components/deeds/DeedCardSkeleton";
import { DeedList } from "@/components/deeds/DeedList";
import { EditProfileDialog } from "@/components/profile/EditProfileDialog";
import { FollowListDialog } from "@/components/profile/FollowListDialog";
import { ProfileAboutCard } from "@/components/profile/ProfileAboutCard";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import { useProfile, type FollowTab } from "@/hooks/useProfile";
import type { Profile } from "@/types";

type ProfileDeeds = ReturnType<typeof useProfile>["deeds"];

function DeedHistory({ profile, deeds }: { profile: Profile; deeds: ProfileDeeds }) {
  const isSelf = profile.viewer.isSelf;
  if (deeds.status === "loading" || deeds.status === "idle") return <FeedSkeleton count={2} />;
  if (deeds.status === "error") return <ErrorState message={deeds.error ?? undefined} onRetry={deeds.refresh} />;
  if (deeds.deeds.length === 0) {
    return (
      <EmptyState
        icon={GalleryAddLinear}
        title={isSelf ? "Share your first good deed" : "No deeds shared yet"}
        description={isSelf ? "It doesn't have to be big. Watering a plant counts." : `When ${profile.name.split(" ")[0]} shares a deed, it'll show up here.`}
        action={
          isSelf && (
            <Button asChild size="sm">
              <Link href={ROUTES.create}>Share a deed</Link>
            </Button>
          )
        }
      />
    );
  }
  return <DeedList deeds={deeds.deeds} hasMore={deeds.hasMore} loadingMore={deeds.loadingMore} error={deeds.error} onLoadMore={deeds.loadMore} />;
}

function MissingProfile() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <BackButton />
      <EmptyState icon={UserCrossRoundedLinear} title="We couldn't find that person" description="Check the username, or they may not be on Good Deeds yet." />
    </div>
  );
}

function ProfileView({ username }: { username: string }) {
  const { profile, status, reload, deeds } = useProfile(username);
  const [followTab, setFollowTab] = useState<FollowTab | null>(null);
  const [editing, setEditing] = useState(false);

  if (!profile) {
    if (status === "missing") return <MissingProfile />;
    if (status === "error") return <ErrorState onRetry={reload} />;
    return <Skeleton className="h-80 w-full rounded-3xl" />;
  }

  const possessive = profile.viewer.isSelf ? "Your" : `${profile.name.split(" ")[0]}'s`;

  return (
    <div className="space-y-6">
      <ProfileHeader
        profile={profile}
        onEdit={() => setEditing(true)}
        onShowFollowers={() => setFollowTab("followers")}
        onShowFollowing={() => setFollowTab("following")}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <aside className="space-y-5 lg:order-last">
          <ProfileAboutCard profile={profile} />
        </aside>
        <section className="min-w-0 space-y-4" aria-labelledby="deed-history">
          <h2 id="deed-history" className="text-xl font-semibold text-forest">
            {possessive} deeds
          </h2>
          <DeedHistory profile={profile} deeds={deeds} />
        </section>
      </div>

      <FollowListDialog profile={profile} open={followTab} onOpenChange={setFollowTab} />
      {profile.viewer.isSelf && <EditProfileDialog profile={profile} open={editing} onOpenChange={setEditing} />}
    </div>
  );
}

function ProfilePage() {
  const username = (useSearchParams().get("name") ?? "").toLowerCase();
  if (!username) return <MissingProfile />;
  return <ProfileView key={username} username={username} />;
}

export default function Page() {
  return (
    <Suspense>
      <ProfilePage />
    </Suspense>
  );
}

"use client";

import { UsersGroupRoundedLinear } from "solar-icon-set";

import { EmptyState } from "@/components/common/EmptyState";
import { LoadMore } from "@/components/common/LoadMore";
import { UserRow } from "@/components/discover/UserRow";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFollowList, type FollowTab } from "@/hooks/useProfile";
import type { Profile } from "@/types";

type Props = { profile: Profile; open: FollowTab | null; onOpenChange: (tab: FollowTab | null) => void };

const EMPTY_TEXT: Record<FollowTab, string> = { followers: "No followers yet", following: "Not following anyone yet" };

function PeopleList({ username, tab }: { username: string; tab: FollowTab }) {
  const list = useFollowList(username, tab);
  if (list.status === "loading" || list.status === "idle") {
    return (
      <div className="space-y-4 py-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-11 w-full rounded-2xl" />
        ))}
      </div>
    );
  }
  if (list.people.length === 0) return <EmptyState icon={UsersGroupRoundedLinear} title={EMPTY_TEXT[tab]} className="border-none py-8" />;
  return (
    <div className="space-y-4">
      {list.people.map((person) => (
        <UserRow key={person.id} user={person} />
      ))}
      <LoadMore hasMore={list.hasMore} loadingMore={list.loadingMore} error={list.error} onLoadMore={list.loadMore} version={list.people.length} />
    </div>
  );
}

export function FollowListDialog({ profile, open, onOpenChange }: Props) {
  return (
    <Dialog open={open !== null} onOpenChange={(o) => !o && onOpenChange(null)}>
      <DialogContent className="max-h-[80dvh] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{profile.name}</DialogTitle>
        </DialogHeader>
        {open && (
          <Tabs value={open} onValueChange={(v) => onOpenChange(v as FollowTab)} className="min-h-0 flex-1">
            <TabsList className="w-full">
              <TabsTrigger value="followers" className="flex-1">
                Followers · {profile.stats.followers}
              </TabsTrigger>
              <TabsTrigger value="following" className="flex-1">
                Following · {profile.stats.following}
              </TabsTrigger>
            </TabsList>
            <TabsContent value={open} className="-mx-6 overflow-y-auto px-6 pb-1">
              <PeopleList username={profile.username} tab={open} />
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

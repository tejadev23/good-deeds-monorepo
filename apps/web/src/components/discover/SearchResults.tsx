"use client";

import { MagniferLinear } from "solar-icon-set";

import { EmptyState } from "@/components/common/EmptyState";
import { LoadMore } from "@/components/common/LoadMore";
import { FeedSkeleton } from "@/components/deeds/DeedCardSkeleton";
import { DeedList } from "@/components/deeds/DeedList";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { useDiscover } from "@/hooks/useDiscover";

import { UserRow } from "./UserRow";

type Results = ReturnType<typeof useDiscover>;

function PeopleResults({ people }: { people: Results["people"] }) {
  if (people.status === "loading") return <FeedSkeleton count={1} />;
  if (people.people.length === 0) return <EmptyState icon={MagniferLinear} title="No people found" description="Try their username or another spelling." />;
  return (
    <div className="space-y-4 rounded-3xl border border-border/80 bg-card p-4 shadow-soft">
      {people.people.map((person) => (
        <UserRow key={person.id} user={person} />
      ))}
      <LoadMore hasMore={people.hasMore} loadingMore={people.loadingMore} error={people.error} onLoadMore={people.loadMore} version={people.people.length} />
    </div>
  );
}

function DeedResults({ deeds }: { deeds: Results["deeds"] }) {
  if (deeds.status === "loading") return <FeedSkeleton count={2} />;
  if (deeds.deeds.length === 0) return <EmptyState icon={MagniferLinear} title="No deeds found" description="Try a cause like “trees” or “food”, or a place." />;
  return <DeedList deeds={deeds.deeds} hasMore={deeds.hasMore} loadingMore={deeds.loadingMore} error={deeds.error} onLoadMore={deeds.loadMore} />;
}

export function SearchResults({ query, people, deeds }: Pick<Results, "query" | "people" | "deeds">) {
  return (
    <Tabs defaultValue="people" key={query}>
      <TabsList>
        <TabsTrigger value="people">People</TabsTrigger>
        <TabsTrigger value="deeds">Deeds</TabsTrigger>
      </TabsList>
      <TabsContent value="people" className="mx-auto w-full max-w-2xl">
        <PeopleResults people={people} />
      </TabsContent>
      <TabsContent value="deeds" className="mx-auto w-full max-w-2xl">
        <DeedResults deeds={deeds} />
      </TabsContent>
    </Tabs>
  );
}

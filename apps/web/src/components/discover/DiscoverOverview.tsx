"use client";

import Link from "next/link";
import { StarShineLinear, UsersGroupRoundedLinear } from "solar-icon-set";

import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import type { useDiscover } from "@/hooks/useDiscover";

import { CategoryTiles } from "./CategoryTiles";
import { PersonCard } from "./PersonCard";
import { Section } from "./Section";
import { TrendingDeedTile } from "./TrendingDeedTile";

type Discover = ReturnType<typeof useDiscover>;

const TRENDING_SHOWN = 6;

function TileSkeletons() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="aspect-[4/3] rounded-2xl" />
      ))}
    </div>
  );
}

function Trending({ trending }: { trending: Discover["trending"] }) {
  if (trending.status === "loading" || trending.status === "idle") return <TileSkeletons />;
  if (trending.deeds.length === 0) {
    return (
      <EmptyState
        icon={StarShineLinear}
        title="Nothing trending yet"
        description="Appreciate and comment on deeds you love — the most loved of the week will shine here."
        action={
          <Button asChild size="sm" variant="outline">
            <Link href={ROUTES.feed}>Go to the feed</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {trending.deeds.slice(0, TRENDING_SHOWN).map((deed, i) => (
        <TrendingDeedTile key={deed.id} deed={deed} rank={i + 1} />
      ))}
    </div>
  );
}

function Suggested({ suggestions }: { suggestions: Discover["suggestions"] }) {
  if (suggestions.status === "loading" || suggestions.status === "idle") return <TileSkeletons />;
  if (suggestions.people.length === 0) {
    return (
      <EmptyState
        icon={UsersGroupRoundedLinear}
        title="You're early!"
        description="As more people join and share, we'll suggest some to follow. Invite a friend who does good."
      />
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {suggestions.people.map((person) => (
        <PersonCard key={person.id} user={person} />
      ))}
    </div>
  );
}

/** Discover before searching: people to follow, trending deeds, categories. */
export function DiscoverOverview({ discover }: { discover: Discover }) {
  return (
    <>
      <Section title="People to follow" description="Active members sharing good deeds this month.">
        <Suggested suggestions={discover.suggestions} />
      </Section>
      <Section title="Trending this week" description="The most appreciated and talked-about deeds of the last 7 days.">
        <Trending trending={discover.trending} />
      </Section>
      <Section title="Explore by cause" description="Tap a cause to see it in the feed.">
        <CategoryTiles />
      </Section>
    </>
  );
}

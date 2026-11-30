"use client";

import { useState } from "react";
import { CloseCircleLinear, MagniferLinear } from "solar-icon-set";

import { PageHeader } from "@/components/common/PageHeader";
import { DiscoverOverview } from "@/components/discover/DiscoverOverview";
import { SearchResults } from "@/components/discover/SearchResults";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDiscover } from "@/hooks/useDiscover";

export default function DiscoverPage() {
  const [search, setSearch] = useState("");
  const discover = useDiscover(search);

  return (
    <div className="space-y-8">
      <PageHeader title="Discover" description="Find people and good deeds that inspire you." />

      <div className="relative">
        <MagniferLinear size={20} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search people, deeds or places"
          aria-label="Search people and deeds"
          className="h-14 rounded-full pl-13 pr-12 text-base shadow-soft"
        />
        {search && (
          <Button variant="subtle" size="icon-xs" className="absolute right-3 top-1/2 -translate-y-1/2" onClick={() => setSearch("")} aria-label="Clear search">
            <CloseCircleLinear size={18} />
          </Button>
        )}
      </div>

      {discover.searching ? (
        <SearchResults query={discover.query} people={discover.people} deeds={discover.deeds} />
      ) : (
        <DiscoverOverview discover={discover} />
      )}
    </div>
  );
}

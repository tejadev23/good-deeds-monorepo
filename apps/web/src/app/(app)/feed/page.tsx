"use client";

import { ErrorState } from "@/components/common/ErrorState";
import { ComposerPrompt } from "@/components/deeds/ComposerPrompt";
import { FeedSkeleton } from "@/components/deeds/DeedCardSkeleton";
import { DeedList } from "@/components/deeds/DeedList";
import { FeedEmptyState } from "@/components/deeds/FeedEmptyState";
import { FeedFilters } from "@/components/deeds/FeedFilters";
import { useFeed } from "@/hooks/useFeed";
import { useMe } from "@/hooks/useSession";
import { timeOfDayGreeting } from "@/lib/greeting";

type Feed = ReturnType<typeof useFeed>;

function FeedBody({ feed }: { feed: Feed }) {
  if (feed.status === "loading" || feed.status === "idle") return <FeedSkeleton />;
  if (feed.status === "error") return <ErrorState message={feed.error ?? undefined} onRetry={feed.refresh} />;
  if (feed.deeds.length === 0) {
    return <FeedEmptyState scope={feed.filters.scope} isFiltered={feed.isFiltered} onClearFilter={() => feed.filters.setCategory("all")} />;
  }
  return (
    <DeedList
      deeds={feed.deeds}
      hasMore={feed.hasMore}
      loadingMore={feed.loadingMore}
      error={feed.error}
      onLoadMore={feed.loadMore}
      endText="You're all caught up 🌿 Thanks for spreading kindness."
    />
  );
}

export default function FeedPage() {
  const me = useMe();
  const feed = useFeed();
  if (!me) return null;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-sm font-medium text-muted-foreground">
          {timeOfDayGreeting()}, {me.name.split(" ")[0]} 👋
        </p>
        <h1 className="text-2xl font-semibold text-forest sm:text-3xl">Community feed</h1>
      </div>

      <ComposerPrompt user={me} />

      <FeedFilters category={feed.filters.category} scope={feed.filters.scope} onCategory={feed.filters.setCategory} onScope={feed.filters.setScope} />

      <FeedBody feed={feed} />
    </div>
  );
}

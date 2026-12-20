"use client";

import Link from "next/link";
import { BookmarkLinear } from "solar-icon-set";

import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { PageHeader } from "@/components/common/PageHeader";
import { FeedSkeleton } from "@/components/deeds/DeedCardSkeleton";
import { DeedList } from "@/components/deeds/DeedList";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { useSaved } from "@/hooks/useSaved";

function SavedBody({ saved }: { saved: ReturnType<typeof useSaved> }) {
  if (saved.status === "loading" || saved.status === "idle") return <FeedSkeleton count={2} />;
  if (saved.status === "error") return <ErrorState message={saved.error ?? undefined} onRetry={saved.refresh} />;
  if (saved.deeds.length === 0) {
    return (
      <EmptyState
        icon={BookmarkLinear}
        title="Nothing saved yet"
        description="Tap the bookmark on any deed to keep it here for inspiration."
        action={
          <Button asChild size="sm">
            <Link href={ROUTES.feed}>Browse the feed</Link>
          </Button>
        }
      />
    );
  }
  return <DeedList deeds={saved.deeds} hasMore={saved.hasMore} loadingMore={saved.loadingMore} error={saved.error} onLoadMore={saved.loadMore} />;
}

export default function SavedPage() {
  const saved = useSaved();
  return (
    <div className="space-y-6">
      <PageHeader title="Saved deeds" description="Ideas and stories you want to come back to." />
      <SavedBody saved={saved} />
    </div>
  );
}

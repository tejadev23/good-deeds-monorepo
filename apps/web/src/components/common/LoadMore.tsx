"use client";

import { RestartLinear } from "solar-icon-set";

import { Button } from "@/components/ui/button";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";

type LoadMoreProps = {
  hasMore: boolean;
  loadingMore: boolean;
  error: string | null;
  onLoadMore: () => void;
  /** Changes after each page (e.g. item count) so a short page keeps loading. */
  version: number;
  /** Shown once everything is loaded (omit for nothing). */
  endText?: string;
};

/** Infinite-scroll footer: loads the next page near the bottom, with a button fallback and retry. */
export function LoadMore({ hasMore, loadingMore, error, onLoadMore, version, endText }: LoadMoreProps) {
  const sentinel = useInfiniteScroll(onLoadMore, hasMore && !loadingMore && !error, version);

  if (!hasMore) return endText ? <p className="py-4 text-center text-sm text-muted-foreground">{endText}</p> : null;

  return (
    <div ref={sentinel} className="flex flex-col items-center gap-2 py-4">
      {error && <p className="text-sm text-muted-foreground">{error}</p>}
      <Button variant="outline" size="sm" onClick={onLoadMore} loading={loadingMore}>
        {error && <RestartLinear size={16} />}
        {error ? "Try again" : "Load more"}
      </Button>
    </div>
  );
}

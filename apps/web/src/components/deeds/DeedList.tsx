"use client";

import { Fragment, type ReactNode } from "react";

import { LoadMore } from "@/components/common/LoadMore";
import type { Deed } from "@/types";

import { DeedCard } from "./DeedCard";

type DeedListProps = {
  deeds: Deed[];
  hasMore: boolean;
  loadingMore: boolean;
  error: string | null;
  onLoadMore: () => void;
  insert?: { after: number; node: ReactNode };
  endText?: string;
};

/** A cursor-paginated list of deeds that loads more as you scroll. */
export function DeedList({ deeds, hasMore, loadingMore, error, onLoadMore, insert, endText }: DeedListProps) {
  return (
    <div className="space-y-5">
      {deeds.map((deed, index) => (
        <Fragment key={deed.id}>
          <DeedCard deed={deed} />
          {insert && index === Math.min(insert.after, deeds.length) - 1 && insert.node}
        </Fragment>
      ))}
      <LoadMore hasMore={hasMore} loadingMore={loadingMore} error={error} onLoadMore={onLoadMore} version={deeds.length} endText={endText} />
    </div>
  );
}

"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { GhostLinear } from "solar-icon-set";

import { BackButton } from "@/components/common/BackButton";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { CommentComposer } from "@/components/deeds/CommentComposer";
import { CommentList } from "@/components/deeds/CommentList";
import { DeedCard } from "@/components/deeds/DeedCard";
import { FeedSkeleton } from "@/components/deeds/DeedCardSkeleton";
import { RippleSection } from "@/components/ripples/RippleSection";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/config/routes";
import { useComments } from "@/hooks/useComments";
import { useDeed } from "@/hooks/useDeed";
import type { Deed } from "@/types";

function MissingDeed() {
  return (
    <div className="space-y-4">
      <BackButton />
      <EmptyState
        icon={GhostLinear}
        title="This deed isn't here anymore"
        description="It may have been deleted, or the link is incorrect."
        action={
          <Button asChild size="sm">
            <Link href={ROUTES.feed}>Back to the feed</Link>
          </Button>
        }
      />
    </div>
  );
}

function CommentsCard({ deed }: { deed: Deed }) {
  const thread = useComments(deed);
  return (
    <Card id="comments" className="scroll-mt-24">
      <CardHeader>
        <CardTitle>
          Comments <span className="font-sans text-base font-normal text-muted-foreground">({deed.counts.comments})</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <CommentList thread={thread} />
        <div id="comment-composer" className="border-t border-border/70 pt-4">
          <CommentComposer
            draft={thread.draft}
            onDraftChange={thread.setDraft}
            onSubmit={() => void thread.submit()}
            sending={thread.sending}
            canSubmit={thread.canSubmit}
            maxLength={thread.maxLength}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function DeedDetail() {
  const id = useSearchParams().get("id");
  const router = useRouter();
  const { deed, status, retry } = useDeed(id);

  if (deed) {
    return (
      <div className="space-y-4">
        <BackButton />
        <DeedCard
          deed={deed}
          variant="detail"
          onCommentClick={() => document.getElementById("comment-composer")?.querySelector("input")?.focus()}
          onDeleted={() => router.replace(ROUTES.feed)}
        />
        <RippleSection deed={deed} />
        <CommentsCard deed={deed} />
      </div>
    );
  }
  if (status === "missing") return <MissingDeed />;
  if (status === "error") return <ErrorState onRetry={retry} />;
  return <FeedSkeleton count={1} />;
}

export default function Page() {
  return (
    <Suspense>
      <DeedDetail />
    </Suspense>
  );
}

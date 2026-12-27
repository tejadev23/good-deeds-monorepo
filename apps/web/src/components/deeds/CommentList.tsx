"use client";

import Link from "next/link";
import { ChatRoundLineLinear, TrashBinMinimalisticLinear } from "solar-icon-set";

import { TeamBadge } from "@/components/common/TeamBadge";
import { ErrorState } from "@/components/common/ErrorState";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import type { useComments } from "@/hooks/useComments";
import { formatRelativeTime } from "@/lib/format";
import type { Comment } from "@/types";

type Thread = ReturnType<typeof useComments>;

function CommentSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading comments">
      {[0, 1].map((i) => (
        <div key={i} className="flex gap-3">
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="h-14 flex-1 rounded-2xl" />
        </div>
      ))}
    </div>
  );
}

function CommentItem({ comment, thread }: { comment: Comment; thread: Thread }) {
  const { author } = comment;
  return (
    <li className="group flex gap-3 animate-in fade-in-0 slide-in-from-bottom-1">
      <UserAvatar user={author} size="sm" linked />
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl rounded-tl-md bg-muted px-3.5 py-2.5">
          <Link href={ROUTES.profile(author.username)} className="text-sm font-semibold hover:underline">
            {author.name}
          </Link>
          {author.isTeam && <TeamBadge className="ml-1.5 align-middle" />}
          <p className="whitespace-pre-line break-words text-sm text-foreground/90">{comment.text}</p>
        </div>
        <div className="mt-1 flex items-center gap-2 pl-3">
          <span className="text-xs text-muted-foreground">{formatRelativeTime(comment.createdAt)}</span>
          {thread.canRemove(comment) && (
            <Button
              variant="link"
              size="bare"
              onClick={() => void thread.remove(comment.id)}
              loading={thread.removingId === comment.id}
              className="text-xs text-muted-foreground"
              aria-label="Delete comment"
            >
              {thread.removingId !== comment.id && <TrashBinMinimalisticLinear size={13} />} Delete
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}

export function CommentList({ thread }: { thread: Thread }) {
  if (thread.status === "loading" || thread.status === "idle") return <CommentSkeleton />;
  if (thread.status === "error") return <ErrorState message={thread.error ?? undefined} onRetry={thread.retry} />;

  if (thread.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
        <ChatRoundLineLinear size={28} />
        <p className="text-sm">No comments yet. Say something encouraging!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-4">
        {thread.items.map((comment) => (
          <CommentItem key={comment.id} comment={comment} thread={thread} />
        ))}
      </ul>
      {thread.hasMore && (
        <Button variant="outline" size="sm" onClick={thread.loadMore} loading={thread.loadingMore} className="w-full">
          Show more comments
        </Button>
      )}
    </div>
  );
}

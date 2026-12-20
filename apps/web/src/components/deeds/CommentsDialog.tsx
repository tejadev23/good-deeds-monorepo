"use client";

import { useEffect, useRef } from "react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useComments } from "@/hooks/useComments";
import type { Deed } from "@/types";

import { CommentComposer } from "./CommentComposer";
import { CommentList } from "./CommentList";

type CommentsDialogProps = { deed: Deed; open: boolean; onOpenChange: (open: boolean) => void };

export function CommentsDialog({ deed, open, onOpenChange }: CommentsDialogProps) {
  const thread = useComments(deed, open);
  const listEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) listEnd.current?.scrollIntoView({ block: "end" });
  }, [open, thread.items.length]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Comments</DialogTitle>
          <DialogDescription className="line-clamp-1">{deed.title}</DialogDescription>
        </DialogHeader>
        <div className="-mx-6 min-h-24 flex-1 overflow-y-auto px-6">
          <CommentList thread={thread} />
          <div ref={listEnd} />
        </div>
        <CommentComposer
          draft={thread.draft}
          onDraftChange={thread.setDraft}
          onSubmit={() => void thread.submit()}
          sending={thread.sending}
          canSubmit={thread.canSubmit}
          maxLength={thread.maxLength}
          autoFocus
        />
      </DialogContent>
    </Dialog>
  );
}

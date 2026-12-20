"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { LIMITS } from "@repo/shared";
import { errorMessage } from "@/services";
import { EMPTY_THREAD, useCommentStore } from "@/store/commentStore";
import type { Comment, Deed } from "@/types";

import { useMe } from "./useSession";

/** A deed's comment thread. Loads when `enabled` (e.g. the dialog opened). */
export function useComments(deed: Pick<Deed, "id" | "viewer">, enabled = true) {
  const me = useMe();
  const thread = useCommentStore((s) => s.threads[deed.id]) ?? EMPTY_THREAD;
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    if (enabled) void useCommentStore.getState().load(deed.id);
  }, [enabled, deed.id]);

  const submit = async () => {
    const text = draft.trim();
    if (!text) return;
    setSending(true);
    try {
      await useCommentStore.getState().add(deed.id, text);
      setDraft("");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSending(false);
    }
  };

  const remove = async (commentId: string) => {
    setRemovingId(commentId);
    try {
      await useCommentStore.getState().remove(deed.id, commentId);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setRemovingId(null);
    }
  };

  /** Commenters, the deed's author and admins can remove a comment. */
  const canRemove = (comment: Comment) => comment.author.id === me?.id || deed.viewer.isAuthor || me?.role === "ADMIN";

  return {
    ...thread,
    hasMore: thread.nextCursor !== null,
    loadMore: () => void useCommentStore.getState().loadMore(deed.id),
    retry: () => void useCommentStore.getState().load(deed.id),
    draft,
    setDraft,
    maxLength: LIMITS.comment,
    sending,
    submit,
    canSubmit: draft.trim().length > 0 && !sending,
    canRemove,
    removingId,
    remove,
  };
}

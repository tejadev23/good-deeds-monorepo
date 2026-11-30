"use client";

import { Plain2Linear } from "solar-icon-set";

import { UserAvatar } from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMe } from "@/hooks/useSession";

type CommentComposerProps = {
  draft: string;
  onDraftChange: (value: string) => void;
  onSubmit: () => void;
  sending: boolean;
  canSubmit: boolean;
  maxLength: number;
  autoFocus?: boolean;
};

export function CommentComposer({ draft, onDraftChange, onSubmit, sending, canSubmit, maxLength, autoFocus }: CommentComposerProps) {
  const viewer = useMe();
  if (!viewer) return null;

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <UserAvatar user={viewer} size="sm" />
      <Input
        value={draft}
        onChange={(e) => onDraftChange(e.target.value)}
        placeholder="Add a kind word…"
        aria-label="Write a comment"
        maxLength={maxLength}
        autoFocus={autoFocus}
        className="h-10 rounded-full"
      />
      <Button type="submit" size="icon-sm" disabled={!canSubmit} loading={sending} aria-label="Post comment">
        {!sending && <Plain2Linear size={18} />}
      </Button>
    </form>
  );
}

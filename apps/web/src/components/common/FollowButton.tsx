"use client";

import { UserCheckRoundedLinear, UserPlusRoundedLinear } from "solar-icon-set";

import { Button, type ButtonProps } from "@/components/ui/button";
import { useFollow } from "@/hooks/useProfile";

type FollowButtonProps = {
  username: string;
  /** Whether the viewer already follows them, when the caller knows. */
  initialFollowing?: boolean;
  size?: ButtonProps["size"];
  className?: string;
  compact?: boolean;
};

export function FollowButton({ username, initialFollowing = false, size = "sm", className, compact = false }: FollowButtonProps) {
  const { following, pending, toggle } = useFollow(username, initialFollowing);
  const label = following ? "Following" : "Follow";
  const Icon = following ? UserCheckRoundedLinear : UserPlusRoundedLinear;

  return (
    <Button
      size={size}
      variant={following ? "outline" : "default"}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void toggle();
      }}
      loading={pending}
      aria-pressed={following}
      aria-label={compact ? label : undefined}
      className={className}
    >
      {!pending && <Icon size={16} />}
      {!compact && label}
    </Button>
  );
}

"use client";

import { HandHeartLinear, HeartLinear, StarRingsLinear } from "solar-icon-set";

import { CategoryBadge } from "@/components/common/CategoryBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useProfileActions } from "@/hooks/useProfile";
import { pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types";

function Fact({ icon: Icon, text }: { icon: typeof HeartLinear; text: string }) {
  return (
    <li className="flex items-center gap-2.5 text-sm">
      <span className="flex size-8 items-center justify-center rounded-xl bg-sage-subtle text-forest">
        <Icon size={16} />
      </span>
      {text}
    </li>
  );
}

/** Interests, impact and vouches — what the community can see about someone. */
export function ProfileAboutCard({ profile }: { profile: Profile }) {
  const { pending, setVouched } = useProfileActions(profile.username);
  const { stats, viewer } = profile;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">About</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {profile.interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {profile.interests.map((interest) => (
              <CategoryBadge key={interest} category={interest} />
            ))}
          </div>
        )}
        <ul className="space-y-3">
          <Fact icon={HeartLinear} text={`${pluralize(stats.likesReceived, "appreciation")} received`} />
          <Fact icon={StarRingsLinear} text={`Inspired ${pluralize(stats.ripplesInspired, "deed")} by others`} />
          <Fact icon={HandHeartLinear} text={`Vouched for by ${pluralize(stats.vouches, "person", "people")}`} />
        </ul>
        {!viewer.isSelf && (
          <div className="space-y-2 rounded-2xl bg-sage-subtle/60 p-4">
            <p className="text-sm text-foreground/80">Know {profile.name.split(" ")[0]} in real life and seen them do real good?</p>
            <Button
              size="sm"
              variant={viewer.vouched ? "outline" : "default"}
              onClick={() => void setVouched(!viewer.vouched)}
              loading={pending === "vouch"}
              aria-pressed={viewer.vouched}
              className={cn("w-full", viewer.vouched && "bg-card")}
            >
              {pending !== "vouch" && <HandHeartLinear size={16} />}
              {viewer.vouched ? "You vouched for them" : "Vouch for them"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

import Link from "next/link";
import { LeafLinear, MagniferLinear, UsersGroupRoundedLinear } from "solar-icon-set";

import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";

type FeedEmptyStateProps = { scope: "all" | "following"; isFiltered: boolean; onClearFilter: () => void };

/** A brand-new community has no deeds yet — make that an invitation, not an error. */
export function FeedEmptyState({ scope, isFiltered, onClearFilter }: FeedEmptyStateProps) {
  if (isFiltered) {
    return (
      <EmptyState
        icon={MagniferLinear}
        title="Nothing in this category yet"
        description="Be the one to start it — or look at everything for now."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" size="sm" onClick={onClearFilter}>
              Show all categories
            </Button>
            <Button asChild size="sm">
              <Link href={ROUTES.create}>Share a deed</Link>
            </Button>
          </div>
        }
      />
    );
  }
  if (scope === "following") {
    return (
      <EmptyState
        icon={UsersGroupRoundedLinear}
        title="Your following feed is quiet"
        description="Follow a few people and their good deeds will show up here."
        action={
          <Button asChild size="sm">
            <Link href={ROUTES.discover}>Find people to follow</Link>
          </Button>
        }
      />
    );
  }
  return (
    <EmptyState
      icon={LeafLinear}
      title="The first good deed could be yours"
      description="Good Deeds is just getting started. Share something kind you did recently — a neighbour helped, a tree watered, a meal shared — and inspire the people who come next."
      action={
        <Button asChild>
          <Link href={ROUTES.create}>Share the first deed</Link>
        </Button>
      }
    />
  );
}

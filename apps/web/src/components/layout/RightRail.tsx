"use client";

import Link from "next/link";

import { FollowButton } from "@/components/common/FollowButton";
import { UserRow } from "@/components/discover/UserRow";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/config/routes";
import { useSuggestions } from "@/hooks/useDiscover";
import { pluralize } from "@/lib/format";

export function RightRail() {
  const { people } = useSuggestions();

  return (
    <aside className="sticky top-0 hidden h-dvh w-80 shrink-0 flex-col gap-5 overflow-y-auto py-6 pr-6 scrollbar-none xl:flex">
      {people.length > 0 && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">People to follow</CardTitle>
            <Link href={ROUTES.discover} className="text-xs font-semibold text-primary hover:underline">
              See all
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {people.slice(0, 4).map((person) => (
              <UserRow
                key={person.id}
                user={person}
                subtitle={person.recentDeeds > 0 ? `${pluralize(person.recentDeeds, "deed")} this month` : `@${person.username}`}
                action={<FollowButton username={person.username} size="xs" compact />}
              />
            ))}
          </CardContent>
        </Card>
      )}

      <p className="px-2 text-xs leading-relaxed text-muted-foreground">
        Real people sharing real good deeds. Small actions. A better world. 🌱
      </p>
    </aside>
  );
}

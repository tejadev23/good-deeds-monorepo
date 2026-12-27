import Link from "next/link";
import { StarRingsLinear } from "solar-icon-set";

import { TeamBadge } from "@/components/common/TeamBadge";
import { ROUTES } from "@/config/routes";
import type { Deed } from "@/types";

export function InspiredByLine({ origin }: { origin: NonNullable<Deed["inspiredBy"]> }) {
  return (
    <Link
      href={ROUTES.deed(origin.id)}
      className="group flex items-center gap-2 rounded-xl bg-cat-community-subtle/70 px-3 py-2 text-sm text-cat-community transition-colors hover:bg-cat-community-subtle"
    >
      <StarRingsLinear size={16} className="shrink-0" />
      <span className="min-w-0 truncate">
        Inspired by <span className="font-semibold">{origin.author.name.split(" ")[0]}&apos;s</span>
        {origin.author.isTeam && <TeamBadge className="mx-1 align-middle" />} “<span className="group-hover:underline">{origin.title}</span>”
      </span>
    </Link>
  );
}

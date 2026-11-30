import type { Database, Prisma } from "@repo/database";
import type { Page, UserSearchQuery, UserSummaryDto } from "@repo/shared";
import { cursorArgs, toPage } from "../../lib/pagination";
import { toUserSummary, userSummarySelect } from "../../lib/serializers";
import { hiddenAuthorIds } from "../deeds/service";

/** People others may see: onboarded, not suspended, not blocked either way. */
export async function visibleMemberWhere(db: Database, viewerId: string | undefined): Promise<Prisma.UserWhereInput> {
  const hidden = await hiddenAuthorIds(db, viewerId);
  return {
    onboardedAt: { not: null },
    status: "ACTIVE",
    ...(hidden.length ? { id: { notIn: hidden } } : {}),
  };
}

/** Case-insensitive match on username or display name, alphabetical by username. */
export async function searchMembers(
  db: Database,
  viewerId: string | undefined,
  { q, cursor, limit }: UserSearchQuery,
): Promise<Page<UserSummaryDto>> {
  const rows = await db.user.findMany({
    where: {
      AND: [
        await visibleMemberWhere(db, viewerId),
        {
          OR: [
            { username: { contains: q.toLowerCase() } },
            { name: { contains: q, mode: "insensitive" } },
          ],
        },
      ],
    },
    select: userSummarySelect,
    orderBy: [{ username: "asc" }, { id: "asc" }],
    ...cursorArgs(cursor, limit),
  });
  return toPage(rows, limit, toUserSummary);
}

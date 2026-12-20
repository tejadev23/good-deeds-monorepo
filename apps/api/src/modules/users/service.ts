import type { Database, Prisma } from "@repo/database";
import type { Page, SuggestedUserDto, UserSearchQuery, UserSummaryDto } from "@repo/shared";
import { cursorArgs, toPage } from "../../lib/pagination";
import { toUserSummary, userSummarySelect } from "../../lib/serializers";
import { hiddenAuthorIds, visibleDeedWhere } from "../deeds/service";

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

const SUGGESTION_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * People to follow: whoever shared the most visible deeds in the last 30 days,
 * then (so a young community isn't empty) the newest members. Never the viewer,
 * people they already follow, or anyone blocked either way.
 */
export async function suggestedMembers(
  db: Database,
  viewerId: string | undefined,
  limit: number,
): Promise<Page<SuggestedUserDto>> {
  const candidate: Prisma.UserWhereInput = {
    AND: [
      await visibleMemberWhere(db, viewerId),
      viewerId ? { id: { not: viewerId }, followers: { none: { followerId: viewerId } } } : {},
    ],
  };

  const active = await db.deed.groupBy({
    by: ["authorId"],
    where: {
      AND: [
        await visibleDeedWhere(db, viewerId),
        { createdAt: { gte: new Date(Date.now() - SUGGESTION_WINDOW_MS) }, author: candidate },
      ],
    },
    _count: { authorId: true },
    orderBy: [{ _count: { authorId: "desc" } }, { authorId: "asc" }],
    take: limit,
  });
  const activeIds = active.map((row) => row.authorId);

  const [activeUsers, newest] = await Promise.all([
    db.user.findMany({ where: { id: { in: activeIds } }, select: userSummarySelect }),
    activeIds.length < limit
      ? db.user.findMany({
          where: { AND: [candidate, { id: { notIn: activeIds } }] },
          select: userSummarySelect,
          orderBy: [{ onboardedAt: "desc" }, { id: "desc" }],
          take: limit - activeIds.length,
        })
      : [],
  ]);

  const byId = new Map(activeUsers.map((user) => [user.id, user]));
  const items: SuggestedUserDto[] = [
    ...active.flatMap((row) => {
      const user = byId.get(row.authorId);
      return user ? [{ ...toUserSummary(user), recentDeeds: row._count.authorId }] : [];
    }),
    ...newest.map((user) => ({ ...toUserSummary(user), recentDeeds: 0 })),
  ];
  return { items, nextCursor: null };
}

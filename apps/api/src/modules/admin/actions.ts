import type { Database, Prisma } from "@repo/database";
import type { AdminActionDto, AdminActionsQuery, Page } from "@repo/shared";
import { cursorArgs, toPage } from "../../lib/pagination";
import { toUserSummary, userSummarySelect } from "../../lib/serializers";

const actionInclude = { actor: { select: userSummarySelect } } satisfies Prisma.AdminActionInclude;
type ActionRow = Prisma.AdminActionGetPayload<{ include: typeof actionInclude }>;

/** The admin action log, newest first. */
export async function listAdminActions(db: Database, query: AdminActionsQuery): Promise<Page<AdminActionDto>> {
  const rows: ActionRow[] = await db.adminAction.findMany({
    where: {
      ...(query.actorId && { actorId: query.actorId }),
      ...(query.targetId && { targetId: query.targetId }),
    },
    include: actionInclude,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...cursorArgs(query.cursor, query.limit),
  });

  const userIds = rows.filter((row) => row.targetType === "USER" && row.targetId).map((row) => row.targetId!);
  const users = await db.user.findMany({ where: { id: { in: userIds } }, select: userSummarySelect });
  const byId = new Map(users.map((user) => [user.id, toUserSummary(user)]));

  return toPage(rows, query.limit, (row) => ({
    id: row.id,
    action: row.action,
    actor: row.actor ? toUserSummary(row.actor) : null,
    targetType: row.targetType,
    targetId: row.targetId,
    targetUser: (row.targetType === "USER" && row.targetId && byId.get(row.targetId)) || null,
    details: (row.details ?? {}) as Record<string, unknown>,
    createdAt: row.createdAt.toISOString(),
  }));
}

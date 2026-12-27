import type { Database, Prisma, User } from "@repo/database";
import type { AdminUserDto, AdminUsersQuery, Page } from "@repo/shared";
import { conflict, forbidden, notFound } from "../../lib/errors";
import { cursorArgs, toPage } from "../../lib/pagination";
import { toUserSummary } from "../../lib/serializers";
import { logAdminAction } from "./log";

/** Any fixed number works; it just has to be the same for every role change. */
const ROLE_CHANGE_LOCK = 4_242_001;

const adminUserSelect = {
  id: true,
  username: true,
  name: true,
  avatarUrl: true,
  role: true,
  status: true,
  isTeam: true,
  onboardedAt: true,
  createdAt: true,
  _count: { select: { deeds: { where: { deletedAt: null } } } },
} satisfies Prisma.UserSelect;

type AdminUserRow = Prisma.UserGetPayload<{ select: typeof adminUserSelect }>;

export function toAdminUserDto(row: AdminUserRow): AdminUserDto {
  return {
    ...toUserSummary(row),
    role: row.role,
    status: row.status,
    isTeam: row.isTeam,
    onboarded: row.onboardedAt !== null,
    deedCount: row._count.deeds,
    joinedAt: row.createdAt.toISOString(),
  };
}

export async function findAdminUser(db: Database, id: string) {
  const row = await db.user.findUnique({ where: { id }, select: adminUserSelect });
  if (!row) throw notFound("Person");
  return toAdminUserDto(row);
}

/** Everyone, newest first. `q` matches username or name, or an exact email (never returned). */
export async function listUsers(db: Database, query: AdminUsersQuery): Promise<Page<AdminUserDto>> {
  const q = query.q?.trim();
  const where: Prisma.UserWhereInput = {
    ...(q && {
      OR: [
        { username: { contains: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
        { email: q.toLowerCase() },
      ],
    }),
    ...(query.role && { role: query.role }),
    ...(query.status && { status: query.status }),
    ...(query.team !== undefined && { isTeam: query.team }),
  };
  const rows = await db.user.findMany({
    where,
    select: adminUserSelect,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...cursorArgs(query.cursor, query.limit),
  });
  return toPage(rows, query.limit, toAdminUserDto);
}

/**
 * Grants or removes the admin role. Role changes are serialised with an
 * advisory lock so two admins can't demote each other at the same moment and
 * leave nobody in charge. No-ops (already in that role) aren't logged.
 */
export async function setAdminRole(db: Database, actor: User, targetId: string, grant: boolean) {
  if (!grant && targetId === actor.id) throw forbidden("You can't remove your own admin role");

  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${ROLE_CHANGE_LOCK})`;
    const [target, self] = await Promise.all([
      tx.user.findUnique({ where: { id: targetId }, select: { id: true, role: true, isTeam: true, status: true, username: true } }),
      tx.user.findUnique({ where: { id: actor.id }, select: { role: true } }),
    ]);
    if (self?.role !== "ADMIN") throw forbidden();
    if (!target) throw notFound("Person");
    if (target.role === (grant ? "ADMIN" : "USER")) return;

    if (grant) {
      if (target.isTeam) throw conflict("Team accounts can't be admins");
      if (target.status === "SUSPENDED") throw conflict("Unsuspend this person before making them an admin");
    } else if ((await tx.user.count({ where: { role: "ADMIN" } })) <= 1) {
      throw conflict("You can't remove the last admin");
    }

    await tx.user.update({ where: { id: targetId }, data: { role: grant ? "ADMIN" : "USER" } });
    await logAdminAction(tx, {
      actorId: actor.id,
      action: grant ? "GRANT_ADMIN" : "REVOKE_ADMIN",
      targetType: "USER",
      targetId,
      details: { username: target.username },
    });
  });
}

/** Suspends or restores someone. Admins must lose the role before they can be suspended. */
export async function setSuspended(db: Database, actor: User, targetId: string, suspend: boolean) {
  if (targetId === actor.id) throw forbidden("You can't suspend yourself");
  const target = await db.user.findUnique({ where: { id: targetId }, select: { role: true, status: true, username: true } });
  if (!target) throw notFound("Person");
  if (target.status === (suspend ? "SUSPENDED" : "ACTIVE")) return;
  if (suspend && target.role === "ADMIN") throw conflict("Remove their admin role before suspending them");

  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: targetId }, data: { status: suspend ? "SUSPENDED" : "ACTIVE" } });
    await logAdminAction(tx, {
      actorId: actor.id,
      action: suspend ? "SUSPEND_USER" : "UNSUSPEND_USER",
      targetType: "USER",
      targetId,
      details: { username: target.username },
    });
  });
}

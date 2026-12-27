import type { Database, Prisma } from "@repo/database";
import type { AdminReportDto, Page, ReportTargetDto, ResolveReportAction } from "@repo/shared";
import { conflict, forbidden, notFound } from "../../lib/errors";
import { cursorArgs, toPage } from "../../lib/pagination";
import { toUserSummary, userSummarySelect } from "../../lib/serializers";
import { logAdminAction } from "./log";

const reportInclude = { reporter: { select: userSummarySelect } } satisfies Prisma.ReportInclude;
type ReportRow = Prisma.ReportGetPayload<{ include: typeof reportInclude }>;

/** Short previews of everything the given reports point at, keyed by `TYPE:id`. */
async function loadTargets(db: Database, rows: ReportRow[]) {
  const idsOf = (type: ReportRow["targetType"]) => rows.filter((r) => r.targetType === type).map((r) => r.targetId);
  const author = { select: userSummarySelect };
  const [deeds, comments, users] = await Promise.all([
    db.deed.findMany({ where: { id: { in: idsOf("DEED") } }, select: { id: true, title: true, status: true, deletedAt: true, author } }),
    db.comment.findMany({ where: { id: { in: idsOf("COMMENT") } }, select: { id: true, text: true, deletedAt: true, author } }),
    db.user.findMany({ where: { id: { in: idsOf("USER") } }, select: { ...userSummarySelect, status: true } }),
  ]);
  const targets = new Map<string, ReportTargetDto>();
  for (const d of deeds) {
    targets.set(`DEED:${d.id}`, { label: d.title, author: toUserSummary(d.author), removed: !!d.deletedAt || d.status === "HIDDEN" });
  }
  for (const c of comments) {
    targets.set(`COMMENT:${c.id}`, { label: c.text, author: toUserSummary(c.author), removed: !!c.deletedAt });
  }
  for (const u of users) {
    targets.set(`USER:${u.id}`, { label: u.name, author: toUserSummary(u), removed: u.status === "SUSPENDED" });
  }
  return targets;
}

function toAdminReportDto(row: ReportRow, target: ReportTargetDto | undefined): AdminReportDto {
  return {
    id: row.id,
    targetType: row.targetType,
    targetId: row.targetId,
    target: target ?? null,
    reason: row.reason,
    details: row.details,
    status: row.status,
    reporterId: row.reporterId,
    reporter: toUserSummary(row.reporter),
    resolvedById: row.resolvedById,
    resolvedAt: row.resolvedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Open reports, newest first. */
export async function listOpenReports(db: Database, cursor: string | undefined, limit: number): Promise<Page<AdminReportDto>> {
  const rows = await db.report.findMany({
    where: { status: "OPEN" },
    include: reportInclude,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...cursorArgs(cursor, limit),
  });
  const targets = await loadTargets(db, rows);
  return toPage(rows, limit, (row) => toAdminReportDto(row, targets.get(`${row.targetType}:${row.targetId}`)));
}

/**
 * Applies the moderation action, closes every open report about the same thing
 * and logs it. Actions that don't fit the report's target just close it.
 */
export async function resolveReport(db: Database, adminId: string, reportId: string, action: ResolveReportAction) {
  const report = await db.report.findUnique({ where: { id: reportId } });
  if (!report) throw notFound("Report");
  const { targetType, targetId } = report;

  if (action === "suspend_user" && targetType === "USER") {
    if (targetId === adminId) throw forbidden("You can't suspend yourself");
    const target = await db.user.findUnique({ where: { id: targetId }, select: { role: true } });
    if (target?.role === "ADMIN") throw conflict("Remove their admin role before suspending them");
  }

  await db.$transaction(async (tx) => {
    let applied = 0;
    if (action === "hide_deed" && targetType === "DEED") {
      applied = (await tx.deed.updateMany({ where: { id: targetId }, data: { status: "HIDDEN" } })).count;
    }
    if (action === "remove_comment" && targetType === "COMMENT") {
      applied = (await tx.comment.updateMany({ where: { id: targetId, deletedAt: null }, data: { deletedAt: new Date() } })).count;
    }
    if (action === "suspend_user" && targetType === "USER") {
      applied = (await tx.user.updateMany({ where: { id: targetId, status: "ACTIVE" }, data: { status: "SUSPENDED" } })).count;
    }
    const closed = await tx.report.updateMany({
      where: { targetType, targetId, status: "OPEN" },
      data: { status: action === "dismiss" ? "DISMISSED" : "RESOLVED", resolvedById: adminId, resolvedAt: new Date() },
    });

    await logAdminAction(tx, {
      actorId: adminId,
      action: "RESOLVE_REPORT",
      targetType: "REPORT",
      targetId: report.id,
      details: { resolution: action, reportedType: targetType, reportedId: targetId, reportsClosed: closed.count },
    });
    if (action === "suspend_user" && applied > 0) {
      await logAdminAction(tx, { actorId: adminId, action: "SUSPEND_USER", targetType: "USER", targetId, details: { reportId: report.id } });
    }
  });
}

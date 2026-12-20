import type { Database, Prisma } from "@repo/database";
import type { AdminReportDto, Page, ReportTargetDto } from "@repo/shared";
import { notFound } from "../../lib/errors";
import { cursorArgs, toPage } from "../../lib/pagination";
import { toUserSummary, userSummarySelect } from "../../lib/serializers";

export type ResolveAction = "dismiss" | "hide_deed" | "remove_comment" | "suspend_user";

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

/** Applies the moderation action and closes every open report about the same thing. */
export async function resolveReport(db: Database, adminId: string, reportId: string, action: ResolveAction) {
  const report = await db.report.findUnique({ where: { id: reportId } });
  if (!report) throw notFound("Report");

  await db.$transaction(async (tx) => {
    if (action === "hide_deed" && report.targetType === "DEED") {
      await tx.deed.update({ where: { id: report.targetId }, data: { status: "HIDDEN" } });
    }
    if (action === "remove_comment" && report.targetType === "COMMENT") {
      await tx.comment.update({ where: { id: report.targetId }, data: { deletedAt: new Date() } });
    }
    if (action === "suspend_user" && report.targetType === "USER") {
      await tx.user.update({ where: { id: report.targetId }, data: { status: "SUSPENDED" } });
    }
    await tx.report.updateMany({
      where: { targetType: report.targetType, targetId: report.targetId, status: "OPEN" },
      data: { status: action === "dismiss" ? "DISMISSED" : "RESOLVED", resolvedById: adminId, resolvedAt: new Date() },
    });
  });
}

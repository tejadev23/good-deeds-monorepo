import Link from "next/link";

import type { ResolveReportAction } from "@repo/shared";
import { TeamBadge } from "@/components/common/TeamBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ROUTES } from "@/config/routes";
import { REPORT_REASON_LABELS, RESOLUTION_LABELS, resolutionsFor } from "@/lib/admin-text";
import { formatRelativeTime } from "@/lib/format";
import type { AdminReport } from "@/types";

const TARGET_LABELS: Record<AdminReport["targetType"], string> = { DEED: "Deed", COMMENT: "Comment", USER: "Person", HELP_REQUEST: "Help request" };

/** Where an admin can see the reported thing in context, if anywhere. */
function targetHref(report: AdminReport): string | null {
  if (report.targetType === "DEED") return ROUTES.deed(report.targetId);
  if (report.targetType === "USER" && report.target?.author) return ROUTES.profile(report.target.author.username);
  return null;
}

type AdminReportCardProps = { report: AdminReport; onResolve: (action: ResolveReportAction, report: AdminReport) => void };

export function AdminReportCard({ report, onResolve }: AdminReportCardProps) {
  const href = targetHref(report);
  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Badge variant="outline">{TARGET_LABELS[report.targetType]}</Badge>
        <Badge variant="sun">{REPORT_REASON_LABELS[report.reason]}</Badge>
        {report.target?.removed && <Badge variant="muted">Already removed</Badge>}
        <span>
          reported by @{report.reporter.username} · {formatRelativeTime(report.createdAt)}
        </span>
      </div>

      <ReportTarget report={report} href={href} />
      {report.details && <p className="rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">&ldquo;{report.details}&rdquo;</p>}

      <div className="flex flex-wrap justify-end gap-2">
        {resolutionsFor(report).map((action) => (
          <Button key={action} size="sm" variant={action === "dismiss" ? "outline" : "destructive"} onClick={() => onResolve(action, report)}>
            {RESOLUTION_LABELS[action]}
          </Button>
        ))}
      </div>
    </Card>
  );
}

function ReportTarget({ report, href }: { report: AdminReport; href: string | null }) {
  if (!report.target) return <p className="text-sm text-muted-foreground">This item no longer exists.</p>;
  const { author, label } = report.target;
  return (
    <div className="flex items-start gap-3">
      {author && <UserAvatar user={author} size="sm" />}
      <div className="min-w-0 space-y-0.5">
        {author && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {author.name} · @{author.username} {author.isTeam && <TeamBadge />}
          </p>
        )}
        {href ? (
          <Link href={href} className="line-clamp-3 text-sm font-medium hover:underline">
            {label}
          </Link>
        ) : (
          <p className="line-clamp-3 text-sm font-medium">{label}</p>
        )}
      </div>
    </div>
  );
}

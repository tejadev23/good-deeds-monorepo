import { formatRelativeTime } from "@/lib/format";
import type { AdminOverview } from "@/types";

import { DailyChart } from "./DailyChart";
import { StatTile } from "./StatTile";

export function AdminOverviewView({ overview }: { overview: AdminOverview }) {
  const { totals } = overview;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Members" value={totals.members} hint={totals.teamAccounts > 0 ? `plus ${totals.teamAccounts} team` : undefined} />
        <StatTile label="Active this week" value={overview.weeklyActiveUsers} hint="posted, liked, commented, saved or followed" />
        <StatTile label="Deeds shared" value={totals.deeds} />
        <StatTile label="Open reports" value={totals.openReports} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <DailyChart title="New sign-ups" unit="sign-up" days={overview.signupsByDay} />
        <DailyChart title="Deeds shared" unit="deed" days={overview.deedsByDay} />
      </div>
      <p className="text-xs text-muted-foreground">Updated {formatRelativeTime(overview.generatedAt)} · days are in UTC</p>
    </div>
  );
}

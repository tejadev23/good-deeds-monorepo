import type { Database } from "@repo/database";
import { OVERVIEW_DAYS, type AdminOverviewDto, type DailyCountDto } from "@repo/shared";

const DAY_MS = 86_400_000;

/** UTC days from `days - 1` days ago up to today, as YYYY-MM-DD. */
function dayRange(now: Date, days: number): string[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: days }, (_, i) => new Date(today - (days - 1 - i) * DAY_MS).toISOString().slice(0, 10));
}

/**
 * Our timestamp columns are `timestamp without time zone` holding UTC, so raw
 * SQL compares against UTC wall-clock strings — never a JS Date, which the
 * driver would convert using the session's time zone.
 */
const utcTimestamp = (date: Date) => date.toISOString().replace("T", " ").replace("Z", "");

function zeroFill(range: string[], rows: { day: string; count: bigint | number }[]): DailyCountDto[] {
  const counts = new Map(rows.map((row) => [row.day, Number(row.count)]));
  return range.map((date) => ({ date, count: counts.get(date) ?? 0 }));
}

/**
 * Platform numbers for the admin overview. Kept free of request concerns so the
 * future live metrics dashboard can call it directly.
 */
export async function overviewMetrics(db: Database, now = new Date(), days = OVERVIEW_DAYS): Promise<AdminOverviewDto> {
  const range = dayRange(now, days);
  const since = `${range[0]} 00:00:00`;
  const weekAgo = utcTimestamp(new Date(now.getTime() - 7 * DAY_MS));

  const [members, teamAccounts, deeds, openReports, signups, deedsByDay, active] = await Promise.all([
    db.user.count({ where: { onboardedAt: { not: null }, isTeam: false } }),
    db.user.count({ where: { isTeam: true } }),
    db.deed.count({ where: { deletedAt: null } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.$queryRaw<{ day: string; count: bigint }[]>`
      SELECT to_char(created_at, 'YYYY-MM-DD') AS day, count(*) AS count
      FROM users WHERE created_at >= ${since}::timestamp AND is_team = false GROUP BY 1`,
    db.$queryRaw<{ day: string; count: bigint }[]>`
      SELECT to_char(created_at, 'YYYY-MM-DD') AS day, count(*) AS count
      FROM deeds WHERE created_at >= ${since}::timestamp GROUP BY 1`,
    db.$queryRaw<{ count: bigint }[]>`
      SELECT count(DISTINCT a.user_id) AS count FROM (
        SELECT author_id AS user_id FROM deeds WHERE created_at >= ${weekAgo}::timestamp
        UNION ALL SELECT author_id FROM comments WHERE created_at >= ${weekAgo}::timestamp
        UNION ALL SELECT user_id FROM likes WHERE created_at >= ${weekAgo}::timestamp
        UNION ALL SELECT user_id FROM saves WHERE created_at >= ${weekAgo}::timestamp
        UNION ALL SELECT follower_id FROM follows WHERE created_at >= ${weekAgo}::timestamp
      ) a JOIN users u ON u.id = a.user_id WHERE u.is_team = false`,
  ]);

  return {
    generatedAt: now.toISOString(),
    totals: { members, teamAccounts, deeds, openReports },
    weeklyActiveUsers: Number(active[0]?.count ?? 0),
    signupsByDay: zeroFill(range, signups),
    deedsByDay: zeroFill(range, deedsByDay),
  };
}

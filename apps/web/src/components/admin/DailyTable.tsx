import type { DailyCountDto } from "@repo/shared";
import { formatDate, formatNumber } from "@/lib/format";

/** The exact numbers behind a daily chart, newest first. */
export function DailyTable({ days, unit }: { days: DailyCountDto[]; unit: string }) {
  return (
    <div className="max-h-64 overflow-y-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
          <tr>
            <th className="py-1.5 font-medium">Day</th>
            <th className="py-1.5 text-right font-medium capitalize">{unit}s</th>
          </tr>
        </thead>
        <tbody>
          {[...days].reverse().map((day) => (
            <tr key={day.date} className="border-t border-border/60">
              <td className="py-1.5">{formatDate(day.date, "EEE d MMM")}</td>
              <td className="py-1.5 text-right tabular-nums">{formatNumber(day.count)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

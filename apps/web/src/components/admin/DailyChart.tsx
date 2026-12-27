"use client";

import { useState } from "react";

import type { DailyCountDto } from "@repo/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatNumber, pluralize } from "@/lib/format";

import { DailyTable } from "./DailyTable";

/** A round axis top: 1, 2, 5 or 10 × a power of ten, at least 4 so small counts still read. */
function niceMax(max: number) {
  if (max <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 5, 10].find((m) => m * power >= max) ?? 10;
  return step * power;
}

type DailyChartProps = { title: string; unit: string; days: DailyCountDto[] };

/**
 * One series of daily counts as columns: thin bars on one baseline, hairline
 * grid, a hover/focus tooltip per day and a table view for the exact numbers.
 */
export function DailyChart({ title, unit, days }: DailyChartProps) {
  const [showTable, setShowTable] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const total = days.reduce((sum, d) => sum + d.count, 0);
  const top = niceMax(Math.max(...days.map((d) => d.count), 0));
  const active = hovered === null ? null : days[hovered];
  const ticks = [top, top / 2, 0];
  const labelDays = [days[0], days[Math.floor(days.length / 2)], days.at(-1)].filter((d): d is DailyCountDto => d !== undefined);

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            {pluralize(total, unit)} in the last {days.length} days
          </CardDescription>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setShowTable((v) => !v)} aria-pressed={showTable}>
          {showTable ? "Show chart" : "Show table"}
        </Button>
      </CardHeader>
      <CardContent>
        {showTable ? (
          <DailyTable days={days} unit={unit} />
        ) : (
          <div className="space-y-2">
            <div className="relative h-40 pl-8" onMouseLeave={() => setHovered(null)}>
              {ticks.map((tick) => (
                <div key={tick} className="absolute inset-x-0 flex items-center gap-2" style={{ bottom: `${(tick / top) * 100}%` }}>
                  <span className="w-6 translate-y-1/2 text-right text-xs text-muted-foreground">{formatNumber(tick)}</span>
                  <span className="h-px flex-1 translate-y-1/2 bg-border" />
                </div>
              ))}
              <div className="relative flex h-full items-end gap-0.5">
                {days.map((day, index) => (
                  <div
                    key={day.date}
                    role="img"
                    tabIndex={0}
                    aria-label={`${formatDate(day.date, "d MMM")}: ${pluralize(day.count, unit)}`}
                    className="group flex h-full flex-1 cursor-default items-end justify-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onMouseEnter={() => setHovered(index)}
                    onFocus={() => setHovered(index)}
                    onBlur={() => setHovered(null)}
                  >
                    <div
                      className="w-full max-w-6 rounded-t-sm bg-primary transition-opacity group-hover:opacity-80"
                      style={{ height: `${(day.count / top) * 100}%` }}
                    />
                  </div>
                ))}
              </div>
              {active && hovered !== null && (
                <div
                  className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs shadow-soft"
                  style={{ left: `calc(2rem + (100% - 2rem) * ${(hovered + 0.5) / days.length})` }}
                >
                  <span className="font-semibold text-foreground">{formatNumber(active.count)}</span>{" "}
                  <span className="text-muted-foreground">on {formatDate(active.date, "d MMM")}</span>
                </div>
              )}
            </div>
            <div className="flex justify-between pl-8 text-xs text-muted-foreground">
              {labelDays.map((day) => (
                <span key={day.date}>{formatDate(day.date, "d MMM")}</span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

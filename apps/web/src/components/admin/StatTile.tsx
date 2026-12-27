import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";

export function StatTile({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <Card className="space-y-1 p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold text-foreground">{formatNumber(value)}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
}

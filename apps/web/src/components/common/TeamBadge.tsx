import { ShieldStarLinear } from "solar-icon-set";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Marks an official Good Deeds team account, wherever its name appears. */
export function TeamBadge({ className }: { className?: string }) {
  return (
    <Badge variant="secondary" className={cn("h-5 gap-1 px-1.5", className)} title="Official Good Deeds team account">
      <ShieldStarLinear /> Team
    </Badge>
  );
}

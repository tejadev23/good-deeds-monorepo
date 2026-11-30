"use client";

import { CheckCircleLinear } from "solar-icon-set";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** "I was there" — witnesses confirm a deed really happened. */
export function WitnessButton({ confirmed, count, onToggle }: { confirmed: boolean; count: number; onToggle: () => void }) {
  return (
    <Button
      variant="outline"
      size="xs"
      onClick={onToggle}
      aria-pressed={confirmed}
      className={cn("rounded-full", confirmed && "border-primary bg-secondary text-forest hover:bg-secondary")}
    >
      <CheckCircleLinear size={14} />
      I was there{count > 0 && ` · ${count}`}
    </Button>
  );
}

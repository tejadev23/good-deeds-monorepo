"use client";

import { CheckCircleLinear } from "solar-icon-set";

import { Button } from "@/components/ui/button";
import { CATEGORY_LIST } from "@/config/categories";
import { cn } from "@/lib/utils";
import type { DeedCategory } from "@/types";

/** Multi-select chips for the causes someone cares about. */
export function InterestPicker({ value, onToggle }: { value: DeedCategory[]; onToggle: (category: DeedCategory) => void }) {
  return (
    <div role="group" aria-label="Interests" className="flex flex-wrap gap-2">
      {CATEGORY_LIST.map(({ id, label, icon: Icon, textClass, bgClass }) => {
        const selected = value.includes(id);
        return (
          <Button
            key={id}
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={selected}
            onClick={() => onToggle(id)}
            className={cn("rounded-full", selected && cn("border-transparent", bgClass, textClass))}
          >
            {selected ? <CheckCircleLinear size={16} /> : <Icon size={16} />}
            {label}
          </Button>
        );
      })}
    </div>
  );
}

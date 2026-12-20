"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { CATEGORY_LIST } from "@/config/categories";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";
import { useFeedStore } from "@/store/feedStore";

/** Shortcuts into the feed, filtered by category. */
export function CategoryTiles() {
  const router = useRouter();
  const setCategory = useFeedStore((s) => s.setCategory);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {CATEGORY_LIST.map(({ id, label, description, icon: Icon, textClass, bgClass }) => (
        <Button
          key={id}
          variant="bare"
          size="bare"
          onClick={() => {
            setCategory(id);
            router.push(ROUTES.feed);
          }}
          className={cn("flex h-full flex-col items-start justify-between gap-6 rounded-3xl p-4 text-left transition-transform hover:-translate-y-0.5", bgClass)}
        >
          <span className={cn("flex size-11 items-center justify-center rounded-2xl bg-card/80", textClass)}>
            <Icon size={22} />
          </span>
          <span className="space-y-0.5">
            <span className={cn("block font-display text-lg font-semibold", textClass)}>{label}</span>
            <span className="block text-xs text-foreground/70">{description}</span>
          </span>
        </Button>
      ))}
    </div>
  );
}

"use client";

import { useRef } from "react";
import { CameraLinear, TrashBinMinimalisticLinear } from "solar-icon-set";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type PhotoFieldProps = {
  label: string;
  hasPhoto: boolean;
  preparing: boolean;
  onChoose: (file: File) => void;
  onRemove: () => void;
};

/** Change / remove buttons for an avatar or cover photo. */
export function PhotoField({ label, hasPhoto, preparing, onChoose, onRemove }: PhotoFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex gap-2">
      <Button type="button" variant="outline" size="xs" onClick={() => inputRef.current?.click()} loading={preparing}>
        {!preparing && <CameraLinear size={14} />} {label}
      </Button>
      {hasPhoto && (
        <Button type="button" variant="ghost" size="xs" onClick={onRemove} aria-label={`Remove ${label.toLowerCase()}`}>
          <TrashBinMinimalisticLinear size={14} />
        </Button>
      )}
      <Input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onChoose(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

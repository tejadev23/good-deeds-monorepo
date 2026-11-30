"use client";

import { useState } from "react";
import { DangerTriangleLinear, ForbiddenCircleLinear, MenuDotsLinear } from "solar-icon-set";

import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ReportDialog } from "@/components/common/ReportDialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useProfileActions } from "@/hooks/useProfile";
import type { Profile } from "@/types";

/** Block and report someone else's profile. */
export function ProfileMenu({ profile }: { profile: Profile }) {
  const { pending, setBlocked } = useProfileActions(profile.username);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [reporting, setReporting] = useState(false);
  const firstName = profile.name.split(" ")[0];

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon-sm" aria-label="More options">
            <MenuDotsLinear size={18} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={() => setReporting(true)}>
            <DangerTriangleLinear size={18} /> Report profile
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmBlock(true)}>
            <ForbiddenCircleLinear size={18} /> Block {firstName}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ReportDialog targetType="USER" targetId={profile.id} what="profile" open={reporting} onOpenChange={setReporting} />
      <ConfirmDialog
        open={confirmBlock}
        onOpenChange={setConfirmBlock}
        title={`Block ${firstName}?`}
        description="You'll stop following each other and won't see each other's deeds. They won't be told."
        confirmLabel="Block"
        destructive
        loading={pending === "block"}
        onConfirm={async () => {
          if (await setBlocked(true)) setConfirmBlock(false);
        }}
      />
    </>
  );
}

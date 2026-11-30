"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useReport, type ReportReason } from "@/hooks/useReport";

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "FAKE", label: "It didn't really happen" },
  { value: "SPAM", label: "Spam" },
  { value: "SELF_PROMOTION", label: "Advertising or self-promotion" },
  { value: "INAPPROPRIATE", label: "Inappropriate content" },
  { value: "HARASSMENT", label: "Harassment or hate" },
  { value: "OTHER", label: "Something else" },
];

type ReportDialogProps = {
  targetType: "DEED" | "COMMENT" | "USER";
  targetId: string;
  /** "deed", "comment", "profile" — used in the copy. */
  what: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ReportDialog({ targetType, targetId, what, open, onOpenChange }: ReportDialogProps) {
  const { sending, send } = useReport(targetType, targetId);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [details, setDetails] = useState("");

  const submit = async () => {
    if (!reason) return;
    if (await send(reason, details)) {
      onOpenChange(false);
      setReason("");
      setDetails("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report this {what}</DialogTitle>
          <DialogDescription>Reports are private. Our moderators review every one.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="report-reason">What&apos;s wrong?</Label>
            <Select value={reason} onValueChange={(value) => setReason(value as ReportReason)}>
              <SelectTrigger id="report-reason">
                <SelectValue placeholder="Choose a reason" />
              </SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="report-details">
              Anything else? <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea id="report-details" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} disabled={!reason} loading={sending}>
            Send report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

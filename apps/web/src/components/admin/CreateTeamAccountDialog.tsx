"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { useCreateTeamAccount } from "@/hooks/useCreateTeamAccount";

type CreateTeamAccountDialogProps = { form: ReturnType<typeof useCreateTeamAccount> };

export function CreateTeamAccountDialog({ form }: CreateTeamAccountDialogProps) {
  return (
    <Dialog open={form.open} onOpenChange={form.setOpen}>
      <DialogContent className="sm:max-w-md">
        <form
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void form.submit();
          }}
        >
          <DialogHeader>
            <DialogTitle>Create a team account</DialogTitle>
            <DialogDescription>
              An official house account with a visible Team badge. It never signs in — admins post as it, and every post is logged. Don&apos;t
              use it to pretend to be a real person.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="team-username">Username</Label>
            <Input id="team-username" value={form.values.username} onChange={(e) => form.setField("username", e.target.value)} placeholder="gooddeeds_team" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="team-name">Display name</Label>
            <Input id="team-name" value={form.values.name} onChange={(e) => form.setField("name", e.target.value)} placeholder="Good Deeds Team" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="team-bio">Bio (optional)</Label>
            <Textarea id="team-bio" value={form.values.bio} onChange={(e) => form.setField("bio", e.target.value)} rows={3} />
          </div>
          {form.error && <p className="text-sm text-destructive">{form.error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => form.setOpen(false)} disabled={form.saving}>
              Cancel
            </Button>
            <Button type="submit" loading={form.saving}>
              Create team account
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

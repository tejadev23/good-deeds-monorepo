"use client";

import { InterestPicker } from "@/components/common/InterestPicker";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SmartImage } from "@/components/ui/smart-image";
import { Textarea } from "@/components/ui/textarea";
import { PROFILE_LIMITS, useEditProfile } from "@/hooks/useEditProfile";
import { imageUrl } from "@/lib/cloudinary";
import type { Profile } from "@/types";

import { PhotoField } from "./PhotoField";

type Props = { profile: Profile; open: boolean; onOpenChange: (open: boolean) => void };

function EditProfileForm({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const form = useEditProfile(profile, onDone);
  const avatar = form.preview("avatar");
  const cover = form.preview("cover");

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        void form.save();
      }}
    >
      <div className="space-y-3">
        <SmartImage src={imageUrl(cover, 900)} alt="" wrapperClassName="h-28 rounded-2xl" />
        <PhotoField label="Cover photo" hasPhoto={Boolean(cover)} preparing={form.preparing === "cover"} onChoose={(f) => form.choosePhoto("cover", f)} onRemove={() => form.removePhoto("cover")} />
        <div className="flex items-center gap-4">
          <UserAvatar user={{ name: form.values.name || profile.name, avatarUrl: imageUrl(avatar, 256) }} size="lg" />
          <PhotoField label="Profile photo" hasPhoto={Boolean(avatar)} preparing={form.preparing === "avatar"} onChoose={(f) => form.choosePhoto("avatar", f)} onRemove={() => form.removePhoto("avatar")} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="profile-name">Name</Label>
        <Input id="profile-name" value={form.values.name} onChange={(e) => form.setField("name", e.target.value)} maxLength={PROFILE_LIMITS.name} />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="profile-bio">Bio</Label>
          <span className="text-xs tabular-nums text-muted-foreground">
            {form.values.bio.length}/{PROFILE_LIMITS.bio}
          </span>
        </div>
        <Textarea id="profile-bio" value={form.values.bio} onChange={(e) => form.setField("bio", e.target.value)} maxLength={PROFILE_LIMITS.bio} rows={3} placeholder="What kind of good do you like to do?" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="profile-location">Location</Label>
        <Input id="profile-location" value={form.values.location} onChange={(e) => form.setField("location", e.target.value)} maxLength={PROFILE_LIMITS.location} placeholder="Neighbourhood, city" />
      </div>
      <div className="space-y-2">
        <Label>Causes you care about</Label>
        <InterestPicker value={form.values.interests} onToggle={form.toggleInterest} />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={form.saving}>
          Cancel
        </Button>
        <Button type="submit" loading={form.saving} disabled={form.preparing !== null}>
          Save changes
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EditProfileDialog({ profile, open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
        </DialogHeader>
        {open && <EditProfileForm profile={profile} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

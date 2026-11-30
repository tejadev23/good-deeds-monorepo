"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { LIMITS, type UploadKind } from "@repo/shared";
import { prepareImage, releaseImage, type PreparedImage } from "@/lib/image";
import { errorMessage, services } from "@/services";
import { useSessionStore } from "@/store/sessionStore";
import { useUserStore } from "@/store/userStore";
import type { DeedCategory, Profile } from "@/types";

export const PROFILE_LIMITS = { name: LIMITS.name, bio: LIMITS.bio, location: LIMITS.location };

interface ProfileValues {
  name: string;
  bio: string;
  location: string;
  interests: DeedCategory[];
}

type PhotoKind = Extract<UploadKind, "avatar" | "cover">;
/** A new photo to upload, `null` to remove the current one, `undefined` to keep it. */
type PhotoChange = PreparedImage | null | undefined;

const valuesFrom = (profile: Profile): ProfileValues => ({
  name: profile.name,
  bio: profile.bio,
  location: profile.location,
  interests: profile.interests,
});

/** The edit-profile dialog: text fields plus avatar / cover uploads. */
export function useEditProfile(profile: Profile, onSaved: () => void) {
  const [values, setValues] = useState(() => valuesFrom(profile));
  const [photos, setPhotos] = useState<Record<PhotoKind, PhotoChange>>({ avatar: undefined, cover: undefined });
  const [preparing, setPreparing] = useState<PhotoKind | null>(null);
  const [saving, setSaving] = useState(false);

  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  });
  useEffect(
    () => () =>
      Object.values(photosRef.current).forEach((photo) => {
        if (photo) releaseImage(photo);
      }),
    [],
  );

  const setField = <K extends keyof ProfileValues>(key: K, value: ProfileValues[K]) => setValues((prev) => ({ ...prev, [key]: value }));

  const toggleInterest = (category: DeedCategory) =>
    setField("interests", values.interests.includes(category) ? values.interests.filter((c) => c !== category) : [...values.interests, category]);

  const replacePhoto = (kind: PhotoKind, next: PhotoChange) =>
    setPhotos((prev) => {
      const old = prev[kind];
      if (old) releaseImage(old);
      return { ...prev, [kind]: next };
    });

  const choosePhoto = async (kind: PhotoKind, file: File) => {
    setPreparing(kind);
    try {
      replacePhoto(kind, await prepareImage(file));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPreparing(null);
    }
  };

  const preview = (kind: PhotoKind) => {
    const change = photos[kind];
    if (change === undefined) return kind === "avatar" ? profile.avatarUrl : profile.coverUrl;
    return change?.previewUrl ?? null;
  };

  const uploadedUrl = async (kind: PhotoKind) => {
    const change = photos[kind];
    if (change === undefined) return undefined;
    if (change === null) return null;
    return (await services.uploads.upload(change.blob, kind)).url;
  };

  const save = async () => {
    if (!values.name.trim()) {
      toast.error("Your name can't be empty.");
      return;
    }
    setSaving(true);
    try {
      const [avatarUrl, coverUrl] = await Promise.all([uploadedUrl("avatar"), uploadedUrl("cover")]);
      const me = await services.me.update({
        name: values.name.trim(),
        bio: values.bio.trim(),
        location: values.location.trim(),
        interests: values.interests,
        ...(avatarUrl !== undefined && { avatarUrl }),
        ...(coverUrl !== undefined && { coverUrl }),
      });
      useSessionStore.getState().setMe(me);
      await useUserStore.getState().loadProfile(profile.username);
      toast.success("Profile updated");
      onSaved();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return {
    values,
    setField,
    toggleInterest,
    preview,
    choosePhoto: (kind: PhotoKind, file: File) => void choosePhoto(kind, file),
    removePhoto: (kind: PhotoKind) => replacePhoto(kind, null),
    preparing,
    saving,
    save,
  };
}

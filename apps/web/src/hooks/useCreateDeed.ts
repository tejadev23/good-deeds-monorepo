"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { LIMITS } from "@repo/shared";
import { ROUTES } from "@/config/routes";
import { toDateInputValue } from "@/lib/format";
import { prepareImage, releaseImage, type PreparedImage } from "@/lib/image";
import { errorMessage, services } from "@/services";
import { useDeedStore } from "@/store/deedStore";
import { useFeedStore } from "@/store/feedStore";
import type { DeedCategory } from "@/types";

import { usePostAs } from "./usePostAs";

export const MAX_IMAGES = LIMITS.deedImages;
export const TITLE_LIMIT = LIMITS.deedTitle;
export const DESCRIPTION_LIMIT = LIMITS.deedDescription;
export const LOCATION_LIMIT = LIMITS.location;

interface DeedFormValues {
  title: string;
  description: string;
  category: DeedCategory | "";
  activityDate: string;
  location: string;
  inspiredById: string;
}

type FormErrors = Partial<Record<keyof DeedFormValues, string>>;
export type SubmitPhase = "idle" | "uploading" | "publishing";

function validate(values: DeedFormValues): FormErrors {
  const errors: FormErrors = {};
  if (values.title.trim().length < 3) errors.title = "Give your deed a short title (at least 3 characters).";
  if (values.description.trim().length < 10) errors.description = "Tell the community a little more about what you did.";
  if (!values.category) errors.category = "Pick the category that fits best.";
  if (!values.activityDate) errors.activityDate = "When did this happen?";
  else if (values.activityDate > toDateInputValue()) errors.activityDate = "The date can't be in the future.";
  return errors;
}

export function useCreateDeed() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const createDeed = useDeedStore((s) => s.create);
  const resetFeedFilters = useFeedStore((s) => s.reset);
  const [values, setValues] = useState<DeedFormValues>(() => ({
    title: "",
    description: "",
    category: "",
    activityDate: toDateInputValue(),
    location: "",
    inspiredById: searchParams.get("inspiredBy") ?? "",
  }));
  const [images, setImages] = useState<PreparedImage[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [processingImages, setProcessingImages] = useState(false);
  const [phase, setPhase] = useState<SubmitPhase>("idle");
  const postAs = usePostAs();

  // The inspiring deed (for the preview) — default the category to its category.
  const origin = useDeedStore((s) => (values.inspiredById ? s.byId[values.inspiredById] : undefined));
  useEffect(() => {
    if (values.inspiredById && !origin) void useDeedStore.getState().fetch(values.inspiredById);
  }, [values.inspiredById, origin]);
  useEffect(() => {
    if (origin) setValues((prev) => (prev.category ? prev : { ...prev, category: origin.category }));
  }, [origin]);

  // Free preview URLs when leaving the page.
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  });
  useEffect(() => () => imagesRef.current.forEach(releaseImage), []);

  const setField = <K extends keyof DeedFormValues>(key: K, value: DeedFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const addImages = async (files: FileList | File[]) => {
    const list = Array.from(files).slice(0, MAX_IMAGES - images.length);
    if (list.length === 0) {
      toast.message(`You can add up to ${MAX_IMAGES} photos.`);
      return;
    }
    setProcessingImages(true);
    try {
      const prepared = await Promise.all(list.map(prepareImage));
      setImages((prev) => [...prev, ...prepared].slice(0, MAX_IMAGES));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setProcessingImages(false);
    }
  };

  const removeImage = (index: number) =>
    setImages((prev) => {
      const removed = prev[index];
      if (removed) releaseImage(removed);
      return prev.filter((_, i) => i !== index);
    });

  const isDirty = values.title !== "" || values.description !== "" || images.length > 0;

  const submit = async () => {
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !values.category) return;
    try {
      setPhase(images.length ? "uploading" : "publishing");
      // Photos go into the folder of whoever is posting, so a team post uses the team's folder.
      const uploaded = await Promise.all(images.map((image) => services.uploads.upload(image.blob, "deeds", postAs.actAs)));
      setPhase("publishing");
      const deed = await createDeed({
        title: values.title.trim(),
        description: values.description.trim(),
        category: values.category,
        activityDate: values.activityDate,
        location: values.location.trim() || undefined,
        images: uploaded,
        inspiredById: origin ? origin.id : undefined,
      }, postAs.actAs);
      resetFeedFilters();
      toast.success("Your good deed is live 🌱", { description: "Thank you for inspiring the community." });
      router.push(ROUTES.deed(deed.id));
    } catch (error) {
      toast.error(errorMessage(error));
      setPhase("idle");
    }
  };

  return {
    values,
    images: images.map((image) => image.previewUrl),
    origin,
    errors,
    setField,
    addImages,
    removeImage,
    processingImages,
    phase,
    submitting: phase !== "idle",
    submit,
    isDirty,
    postAs,
  };
}

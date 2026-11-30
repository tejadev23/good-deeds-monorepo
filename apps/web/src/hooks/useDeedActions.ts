"use client";

import { useState } from "react";
import { toast } from "sonner";

import { absoluteUrl, ROUTES } from "@/config/routes";
import { errorMessage } from "@/services";
import { useDeedStore } from "@/store/deedStore";
import type { Deed } from "@/types";

/** Like, save, "I was there", share and delete for one deed. */
export function useDeedActions(deed: Deed) {
  const react = useDeedStore((s) => s.react);
  const removeDeed = useDeedStore((s) => s.remove);
  const [deleting, setDeleting] = useState(false);

  const toggle = async (reaction: "liked" | "saved" | "confirmed", success?: (on: boolean) => string) => {
    const on = !deed.viewer[reaction];
    try {
      await react(deed.id, reaction, on);
      if (success) toast.success(success(on));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const share = async () => {
    const url = absoluteUrl(ROUTES.deed(deed.id));
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: deed.title, text: `${deed.title} — on Good Deeds`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copied", { description: "Share it and inspire someone today." });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.message("Copy this link", { description: url });
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await removeDeed(deed.id);
      toast.success("Deed deleted");
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      setDeleting(false);
    }
  };

  return {
    isOwner: deed.viewer.isAuthor,
    deleting,
    toggleLike: () => toggle("liked"),
    toggleSave: () => toggle("saved", (on) => (on ? "Saved to your collection" : "Removed from saved")),
    toggleConfirm: () => toggle("confirmed", (on) => (on ? "Thanks for vouching that this happened" : "Removed your confirmation")),
    share,
    remove,
  };
}

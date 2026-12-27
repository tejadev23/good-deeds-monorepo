"use client";

import { useState } from "react";
import { toast } from "sonner";

import { createTeamAccountSchema } from "@repo/shared";
import { errorMessage, isApiError, services } from "@/services";
import { useAdminStore } from "@/store/adminStore";
import { LIST_KEYS } from "@/store/listKeys";
import { useListStore } from "@/store/listStore";

const EMPTY = { username: "", name: "", bio: "" };

/** The "Create team account" dialog: fields, validation and submit. */
export function useCreateTeamAccount() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const setField = (key: keyof typeof EMPTY, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  const submit = async () => {
    const parsed = createTeamAccountSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the details and try again.");
      return;
    }
    setSaving(true);
    try {
      const team = await services.admin.createTeamAccount(parsed.data);
      useAdminStore.getState().addTeamAccount(team);
      useListStore.getState().prepend(LIST_KEYS.adminUsers(JSON.stringify({})), team.id);
      toast.success(`Team account @${team.username} created`);
      setValues(EMPTY);
      setOpen(false);
    } catch (err) {
      if (isApiError(err, "conflict") || isApiError(err, "bad_request")) setError(err.message);
      else toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return {
    open,
    setOpen: (next: boolean) => {
      if (!saving) setOpen(next);
    },
    values,
    setField,
    error,
    saving,
    submit,
  };
}

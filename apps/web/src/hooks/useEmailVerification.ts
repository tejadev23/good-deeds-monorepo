"use client";

import { useState } from "react";
import { toast } from "sonner";

import { errorMessage, services } from "@/services";
import { useSessionStore } from "@/store/sessionStore";

/** Email + password accounts start unverified; this powers the reminder banner. */
export function useEmailVerification() {
  const identity = useSessionStore((s) => s.identity);
  const [pending, setPending] = useState<"resend" | "check" | null>(null);
  const needsVerification = Boolean(identity?.usesPassword && !identity.emailVerified);

  const resend = async () => {
    setPending("resend");
    try {
      await services.auth.resendVerification();
      toast.success("Verification email sent", { description: `Check ${identity?.email ?? "your inbox"}.` });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(null);
    }
  };

  const check = async () => {
    setPending("check");
    try {
      const next = await services.auth.refresh();
      useSessionStore.getState().setIdentity(next);
      if (next?.emailVerified) toast.success("Email verified — thank you!");
      else toast.message("Not verified yet", { description: "Open the link in the email we sent, then try again." });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(null);
    }
  };

  return { needsVerification, email: identity?.email ?? "", pending, resend, check };
}

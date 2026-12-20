"use client";

import { LetterLinear } from "solar-icon-set";

import { Button } from "@/components/ui/button";
import { useEmailVerification } from "@/hooks/useEmailVerification";

/** Gentle reminder for email + password accounts that haven't confirmed their address. */
export function VerifyEmailBanner() {
  const { needsVerification, email, pending, resend, check } = useEmailVerification();
  if (!needsVerification) return null;

  return (
    <div role="status" className="flex flex-col gap-3 rounded-3xl border border-sun/30 bg-sun-subtle px-4 py-3 text-sm sm:flex-row sm:items-center">
      <LetterLinear size={20} className="shrink-0 text-sun" />
      <p className="flex-1">
        Please confirm your email — we sent a link to <span className="font-semibold">{email}</span>.
      </p>
      <div className="flex gap-2">
        <Button variant="ghost" size="xs" onClick={() => void resend()} loading={pending === "resend"} disabled={pending !== null}>
          Resend
        </Button>
        <Button variant="outline" size="xs" onClick={() => void check()} loading={pending === "check"} disabled={pending !== null}>
          I&apos;ve confirmed
        </Button>
      </div>
    </div>
  );
}

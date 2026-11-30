"use client";

import { CheckCircleLinear, DangerCircleLinear, MapPointLinear, RestartCircleLinear } from "solar-icon-set";

import { InterestPicker } from "@/components/common/InterestPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ONBOARDING_LIMITS, useOnboarding, type UsernameCheck } from "@/hooks/useOnboarding";
import { cn } from "@/lib/utils";

function UsernameStatus({ check }: { check: UsernameCheck }) {
  if (check.state === "checking") {
    return (
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <RestartCircleLinear size={14} className="animate-spin" /> Checking…
      </p>
    );
  }
  if (check.state === "available") {
    return (
      <p className="flex items-center gap-1.5 text-xs text-forest">
        <CheckCircleLinear size={14} /> That one&apos;s yours
      </p>
    );
  }
  if (check.state === "unavailable") {
    return (
      <p className="flex items-center gap-1.5 text-xs text-destructive">
        <DangerCircleLinear size={14} /> {check.reason}
      </p>
    );
  }
  return <p className="text-xs text-muted-foreground">3–24 characters: letters, numbers, dots or underscores.</p>;
}

export function OnboardingForm() {
  const form = useOnboarding();

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
          <Input
            id="username"
            value={form.username}
            onChange={(e) => form.setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={24}
            className={cn("pl-9", form.check.state === "unavailable" && "border-destructive")}
            aria-invalid={form.check.state === "unavailable"}
            aria-describedby="username-status"
          />
        </div>
        <div id="username-status" aria-live="polite">
          <UsernameStatus check={form.check} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="name">Your name</Label>
        <Input id="name" value={form.name} onChange={(e) => form.setName(e.target.value)} autoComplete="name" maxLength={ONBOARDING_LIMITS.name} placeholder="How people will see you" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="location">
          <MapPointLinear size={16} /> Location <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input id="location" value={form.location} onChange={(e) => form.setLocation(e.target.value)} maxLength={ONBOARDING_LIMITS.location} placeholder="Neighbourhood, city" />
      </div>

      <div className="space-y-2">
        <Label>
          Causes you care about <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <InterestPicker value={form.interests} onToggle={form.toggleInterest} />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={!form.canSubmit} loading={form.submitting}>
        Join Good Deeds
      </Button>
      <p className="text-center text-xs text-muted-foreground">Signed in as {form.email}</p>
    </form>
  );
}

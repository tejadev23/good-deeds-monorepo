"use client";

import { OnboardingForm } from "@/components/auth/OnboardingForm";
import { SessionError } from "@/components/auth/SessionError";
import { VerifyEmailBanner } from "@/components/auth/VerifyEmailBanner";
import { Logo } from "@/components/common/Logo";
import { ShellSkeleton } from "@/components/layout/ShellSkeleton";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { useRouteGuard, useSignOut } from "@/hooks/useSession";

export default function OnboardingPage() {
  const { status, allowed } = useRouteGuard("onboarding");
  const { signingOut, signOut } = useSignOut();
  if (status === "error") return <SessionError />;
  if (!allowed) return <ShellSkeleton />;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-8 px-6 py-10">
      <div className="flex items-center justify-between">
        <Logo href={ROUTES.onboarding} />
        <Button variant="ghost" size="sm" onClick={() => void signOut()} loading={signingOut}>
          Sign out
        </Button>
      </div>
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold text-forest">Set up your profile</h1>
        <p className="text-muted-foreground">Pick how the community will know you. You can change everything except your username later.</p>
      </div>
      <VerifyEmailBanner />
      <OnboardingForm />
    </div>
  );
}

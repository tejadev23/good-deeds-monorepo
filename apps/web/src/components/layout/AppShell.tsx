"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { SessionError } from "@/components/auth/SessionError";
import { VerifyEmailBanner } from "@/components/auth/VerifyEmailBanner";
import { ROUTES } from "@/config/routes";
import { useUnreadPolling } from "@/hooks/useNotificationsView";
import { useRouteGuard } from "@/hooks/useSession";
import { cn } from "@/lib/utils";

import { BottomNav } from "./BottomNav";
import { MobileHeader } from "./MobileHeader";
import { RightRail } from "./RightRail";
import { ShellSkeleton } from "./ShellSkeleton";
import { Sidebar } from "./Sidebar";

const WIDE_ROUTES = [ROUTES.discover, "/u", ROUTES.admin.overview];

/** Signed-in members only; mounts the shell once they're in. */
export function AppShell({ children }: { children: ReactNode }) {
  const { status, allowed } = useRouteGuard("app");
  if (status === "error") return <SessionError />;
  if (!allowed) return <ShellSkeleton />;
  return <MemberShell>{children}</MemberShell>;
}

function MemberShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  useUnreadPolling();
  const wide = WIDE_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));

  return (
    <div className="flex min-h-dvh">
      <Suspense fallback={null}>
        <Sidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileHeader />
        <div className="flex flex-1 justify-center gap-8 xl:gap-10">
          <main
            id="main"
            className={cn("w-full min-w-0 space-y-4 px-4 pb-28 pt-4 sm:px-6 lg:pb-12 lg:pt-8", wide ? "max-w-5xl" : "max-w-2xl")}
          >
            <VerifyEmailBanner />
            {children}
          </main>
          {!wide && <RightRail />}
        </div>
      </div>
      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </div>
  );
}

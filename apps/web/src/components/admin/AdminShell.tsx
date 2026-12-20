"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { PageHeader } from "@/components/common/PageHeader";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROUTES } from "@/config/routes";
import { useAdminGuard } from "@/hooks/useAdmin";

const SECTIONS = [
  { href: ROUTES.admin.overview, label: "Overview" },
  { href: ROUTES.admin.users, label: "Users" },
  { href: ROUTES.admin.reports, label: "Reports" },
  { href: ROUTES.admin.activity, label: "Activity log" },
];

/** Admins only: section tabs above every admin page. */
export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = useAdminGuard();
  if (!isAdmin) return null;
  const active = SECTIONS.find((s) => s.href === pathname.replace(/\/$/, ""))?.href ?? ROUTES.admin.overview;

  return (
    <div className="space-y-5">
      <PageHeader title="Admin" description="Keep Good Deeds kind, real and running." />
      <Tabs value={active}>
        <div className="-mx-4 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
          <TabsList>
            {SECTIONS.map((section) => (
              <TabsTrigger key={section.href} value={section.href} asChild>
                <Link href={section.href}>{section.label}</Link>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>
      {children}
    </div>
  );
}

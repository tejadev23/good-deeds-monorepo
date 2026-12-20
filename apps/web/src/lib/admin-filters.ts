import type { AdminUserFilters } from "@/services";

export const USER_FILTERS = [
  { value: "all", label: "Everyone" },
  { value: "admins", label: "Admins" },
  { value: "team", label: "Team accounts" },
  { value: "suspended", label: "Suspended" },
] as const;

export type UserFilterValue = (typeof USER_FILTERS)[number]["value"];

const FILTERS: Record<UserFilterValue, Omit<AdminUserFilters, "q">> = {
  all: {},
  admins: { role: "ADMIN" },
  team: { team: true },
  suspended: { status: "SUSPENDED" },
};

export const filtersFor = (value: UserFilterValue) => FILTERS[value];

import type { DeedCategory } from "@/types";

/** Keys for cached lists in `listStore`. Kept in one place so stores can update the right lists. */
export const LIST_KEYS = {
  feed: (scope: "all" | "following", category: DeedCategory | "all") => `feed:${scope}:${category}`,
  saved: "saved",
  author: (username: string) => `author:${username}`,
  ripples: (deedId: string) => `ripples:${deedId}`,
  trending: "trending",
  deedSearch: (query: string) => `deed-search:${query.toLowerCase()}`,
  peopleSearch: (query: string) => `people-search:${query.toLowerCase()}`,
  followers: (username: string) => `followers:${username}`,
  following: (username: string) => `following:${username}`,
  adminUsers: (filters: string) => `admin-users:${filters}`,
  adminReports: "admin-reports",
  adminActions: "admin-actions",
} as const;

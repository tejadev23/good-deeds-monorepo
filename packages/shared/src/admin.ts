import { z } from "zod";
import { CATEGORIES, LIMITS } from "./constants";
import type { UserSummaryDto } from "./dto";
import { categorySchema, usernameSchema } from "./schemas";

/**
 * Admin-only contract (`/v1/admin/*`). Like every other DTO these never carry
 * emails or Firebase uids — admins identify people by username.
 */

export const ADMIN_ACTION_TYPES = [
  "GRANT_ADMIN",
  "REVOKE_ADMIN",
  "SUSPEND_USER",
  "UNSUSPEND_USER",
  "RESOLVE_REPORT",
  "DELETE_DEED",
  "DELETE_COMMENT",
  "CREATE_TEAM_ACCOUNT",
  "ACT_AS",
] as const;
export type AdminActionType = (typeof ADMIN_ACTION_TYPES)[number];
export type AdminTargetType = "USER" | "DEED" | "COMMENT" | "REPORT";

/** How many days of daily series `GET /v1/admin/overview` returns. */
export const OVERVIEW_DAYS = 30;

export interface DailyCountDto {
  /** UTC calendar date, YYYY-MM-DD. */
  date: string;
  count: number;
}

export interface AdminOverviewDto {
  generatedAt: string;
  totals: {
    /** Onboarded people, excluding team accounts. */
    members: number;
    teamAccounts: number;
    /** Deeds that aren't deleted. */
    deeds: number;
    openReports: number;
  };
  /** Distinct non-team people who posted, commented, liked, saved or followed in the last 7 days. */
  weeklyActiveUsers: number;
  /** Oldest first, one entry per UTC day (zero-filled), ending today. */
  signupsByDay: DailyCountDto[];
  deedsByDay: DailyCountDto[];
}

export interface AdminUserDto extends UserSummaryDto {
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED";
  isTeam: boolean;
  onboarded: boolean;
  deedCount: number;
  joinedAt: string;
}

export interface AdminActionDto {
  id: string;
  action: AdminActionType;
  /** null when the action came from the CLI. */
  actor: UserSummaryDto | null;
  targetType: AdminTargetType | null;
  targetId: string | null;
  /** The target person, when the target is a user that still exists. */
  targetUser: UserSummaryDto | null;
  details: Record<string, unknown>;
  createdAt: string;
}

const optionalId = z.uuid().optional();

export const adminUsersQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(LIMITS.name)
    .transform((value) => value.replace(/^@/, ""))
    .optional(),
  role: z.enum(["USER", "ADMIN"]).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  team: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  cursor: optionalId,
  limit: z.coerce.number().int().min(1).max(LIMITS.pageSizeMax).default(LIMITS.pageSizeDefault),
});

export const adminActionsQuerySchema = z.object({
  actorId: optionalId,
  targetId: optionalId,
  cursor: optionalId,
  limit: z.coerce.number().int().min(1).max(LIMITS.pageSizeMax).default(LIMITS.pageSizeDefault),
});

export const resolveReportSchema = z.object({
  action: z.enum(["dismiss", "hide_deed", "remove_comment", "suspend_user"]),
});

/** Header an admin sends to act as one of the team accounts. */
export const ACT_AS_HEADER = "x-act-as";

export const createTeamAccountSchema = z.object({
  username: usernameSchema,
  name: z.string().trim().min(1).max(LIMITS.name),
  bio: z.string().trim().max(LIMITS.bio).default(""),
  location: z.string().trim().max(LIMITS.location).default(""),
  interests: z.array(categorySchema).max(CATEGORIES.length).default([]),
});

export type CreateTeamAccountInput = z.input<typeof createTeamAccountSchema>;
export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;
export type AdminActionsQuery = z.infer<typeof adminActionsQuerySchema>;
export type ResolveReportAction = z.infer<typeof resolveReportSchema>["action"];

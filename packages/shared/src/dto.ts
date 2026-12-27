import type { CategoryKey } from "./constants";

/**
 * Shapes returned by the API. These are the public contract for the web and
 * mobile clients — they intentionally differ from database rows (no firebase
 * uid, no email for other people, counts instead of relation arrays).
 */
export interface UserSummaryDto {
  id: string;
  username: string;
  name: string;
  avatarUrl: string | null;
  /** Official Good Deeds team account — show a "Team" badge next to the name. */
  isTeam: boolean;
}

/** Someone worth following, with how many deeds they shared in the last 30 days. */
export interface SuggestedUserDto extends UserSummaryDto {
  recentDeeds: number;
}

export interface ProfileDto extends UserSummaryDto {
  bio: string;
  location: string;
  coverUrl: string | null;
  interests: CategoryKey[];
  joinedAt: string;
  stats: { deeds: number; followers: number; following: number; likesReceived: number; ripplesInspired: number; vouches: number };
  viewer: { isSelf: boolean; following: boolean; vouched: boolean };
}

export interface MeDto {
  id: string;
  email: string;
  username: string | null;
  name: string;
  avatarUrl: string | null;
  role: "USER" | "ADMIN";
  /** True while an admin is acting as a team account (`X-Act-As`). */
  isTeam: boolean;
  onboarded: boolean;
}

export interface DeedImageDto {
  id: string;
  url: string;
  width: number | null;
  height: number | null;
}

export interface DeedDto {
  id: string;
  author: UserSummaryDto;
  title: string;
  description: string;
  category: CategoryKey;
  location: string | null;
  activityDate: string;
  createdAt: string;
  images: DeedImageDto[];
  inspiredBy: { id: string; title: string; author: UserSummaryDto } | null;
  challenge: { id: string; slug: string; title: string; amount: number; unit: string } | null;
  counts: { likes: number; comments: number; saves: number; ripples: number; confirmations: number };
  viewer: { liked: boolean; saved: boolean; confirmed: boolean; isAuthor: boolean };
}

export interface CommentDto {
  id: string;
  deedId: string;
  author: UserSummaryDto;
  text: string;
  createdAt: string;
}

export interface NotificationDto {
  id: string;
  type: "LIKE" | "COMMENT" | "FOLLOW" | "RIPPLE" | "HELP_OFFER" | "CHALLENGE" | "CONFIRMATION" | "VOUCH" | "MILESTONE";
  actor: UserSummaryDto | null;
  deedId: string | null;
  helpRequestId: string | null;
  message: string | null;
  read: boolean;
  createdAt: string;
}

/**
 * Everything a client needs to upload one photo straight to Cloudinary.
 * POST `uploadUrl` as multipart form data with `file` plus every key in `params`.
 * The response's `public_id`, `secure_url`, `width` and `height` become
 * `{ storagePath, url, width, height }` when creating a deed or updating a profile.
 */
export type ReportTargetType = "DEED" | "COMMENT" | "USER" | "HELP_REQUEST";
export type ReportReason = "SPAM" | "FAKE" | "SELF_PROMOTION" | "INAPPROPRIATE" | "HARASSMENT" | "OTHER";
export type ReportStatus = "OPEN" | "RESOLVED" | "DISMISSED";

/** What a report points at, so a moderator can judge it without opening it. */
export interface ReportTargetDto {
  /** Deed title, comment text or the person's name. */
  label: string;
  /** Who wrote the deed or comment; the person themselves for a USER report. */
  author: UserSummaryDto | null;
  /** Already deleted, hidden by moderation or suspended. */
  removed: boolean;
}

/** A report as admins see it (`GET /v1/admin/reports`). */
export interface AdminReportDto {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  /** null when the reported thing no longer exists. */
  target: ReportTargetDto | null;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  reporterId: string;
  reporter: UserSummaryDto;
  resolvedById: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface UploadSignatureDto {
  uploadUrl: string;
  cloudName: string;
  params: {
    api_key: string;
    timestamp: number;
    /** Media Library folder (Cloudinary dynamic folder mode). */
    asset_folder: string;
    /** Prepended to the generated public id; the API only accepts photos whose public id starts with the caller's prefix. */
    public_id_prefix: string;
    allowed_formats: string;
    /** Cloudinary converts the photo with this before storing it, which also drops its metadata (location…). */
    transformation: string;
    signature: string;
  };
  allowedFormats: string[];
  /** Clients must check this before uploading; Cloudinary can't enforce it per signature. */
  maxFileBytes: number;
  /** Seconds the signature stays valid (Cloudinary rejects timestamps older than an hour). */
  expiresIn: number;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/** Error code (403) on every signed-in request from a suspended account. Clients should leave the app and say so. */
export const ACCOUNT_SUSPENDED = "account_suspended";

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

import type {
  AdminActionDto,
  AdminOverviewDto,
  AdminReportDto,
  AdminUserDto,
  CategoryKey,
  CreateTeamAccountInput,
  ResolveReportAction,
  CommentDto,
  CreateDeedInput,
  DeedDto,
  MeDto,
  NotificationDto,
  OnboardingInput,
  Page,
  ProfileDto,
  ReportInput,
  SuggestedUserDto,
  UpdateProfileInput,
  UploadKind,
  UserSummaryDto,
} from "@repo/shared";

/**
 * Data access used by hooks and stores. The API contract (request bodies and
 * `*Dto` responses) lives in `@repo/shared`; `services/api` implements these
 * interfaces against `/v1`, and Firebase only handles sign-in.
 *
 * Lists are cursor-paginated: pass the previous page's `nextCursor` to get the next page.
 */

/** Who Firebase says is signed in. The app's own profile comes from `MeService.get()`. */
export interface AuthIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  /** True for email + password accounts (Google accounts are verified by Google). */
  usesPassword: boolean;
}

export interface AuthService {
  /** Calls `listener` with the restored session, then on every sign-in / sign-out. Returns an unsubscribe. */
  onChange(listener: (identity: AuthIdentity | null) => void): () => void;
  /** Calls `listener` when any request finds the signed-in account suspended. Returns an unsubscribe. */
  onSuspended(listener: () => void): () => void;
  signInWithGoogle(): Promise<void>;
  signInWithEmail(email: string, password: string): Promise<void>;
  /** Creates the account and sends a verification email. */
  signUpWithEmail(email: string, password: string): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  resendVerification(): Promise<void>;
  /** Re-reads the identity (e.g. after the person clicked the verification link). */
  refresh(): Promise<AuthIdentity | null>;
  signOut(): Promise<void>;
}

export interface UsernameAvailability {
  available: boolean;
  reason?: string;
}

export interface MeService {
  /** The signed-in person's account (created by the API on first call). */
  get(): Promise<MeDto>;
  usernameAvailable(username: string): Promise<UsernameAvailability>;
  onboard(input: OnboardingInput): Promise<MeDto>;
  update(input: UpdateProfileInput): Promise<MeDto>;
  saved(cursor?: string): Promise<Page<DeedDto>>;
}

export interface UserService {
  profile(username: string): Promise<ProfileDto>;
  followers(username: string, cursor?: string): Promise<Page<UserSummaryDto>>;
  following(username: string, cursor?: string): Promise<Page<UserSummaryDto>>;
  search(query: string, cursor?: string): Promise<Page<UserSummaryDto>>;
  suggested(limit?: number): Promise<SuggestedUserDto[]>;
  setFollowing(username: string, following: boolean): Promise<void>;
  setVouched(username: string, vouched: boolean): Promise<void>;
  setBlocked(username: string, blocked: boolean): Promise<void>;
}

export interface FeedParams {
  scope?: "all" | "following";
  category?: CategoryKey;
  q?: string;
  /** Username. */
  author?: string;
  sort?: "recent" | "trending";
}

export interface DeedService {
  list(params: FeedParams, cursor?: string): Promise<Page<DeedDto>>;
  get(id: string): Promise<DeedDto>;
  /** `actAs`: admins posting as a team account. */
  create(input: CreateDeedInput, actAs?: string): Promise<DeedDto>;
  remove(id: string): Promise<void>;
  ripples(id: string, cursor?: string): Promise<Page<DeedDto>>;
  setLiked(id: string, liked: boolean): Promise<void>;
  setSaved(id: string, saved: boolean): Promise<void>;
  /** "I was there". */
  setConfirmed(id: string, confirmed: boolean): Promise<void>;
}

export interface CommentService {
  /** Oldest first. */
  list(deedId: string, cursor?: string): Promise<Page<CommentDto>>;
  add(deedId: string, text: string): Promise<CommentDto>;
  remove(commentId: string): Promise<void>;
}

export interface NotificationService {
  list(cursor?: string): Promise<Page<NotificationDto>>;
  unreadCount(): Promise<number>;
  markRead(id: string): Promise<void>;
  markAllRead(): Promise<void>;
}

/** What a finished upload gives back — the shape deeds and profiles accept. */
export interface UploadedImage {
  storagePath: string;
  url: string;
  width?: number;
  height?: number;
}

export interface UploadService {
  /** Uploads one (already resized) photo straight to Cloudinary using a signature from the API. */
  upload(file: Blob, kind: UploadKind, actAs?: string): Promise<UploadedImage>;
}

export interface ReportService {
  create(input: ReportInput): Promise<void>;
}

export interface AdminUserFilters {
  q?: string;
  role?: "USER" | "ADMIN";
  status?: "ACTIVE" | "SUSPENDED";
  team?: boolean;
}

/** `/v1/admin` — only works for admins. */
export interface AdminService {
  overview(): Promise<AdminOverviewDto>;
  users(filters: AdminUserFilters, cursor?: string): Promise<Page<AdminUserDto>>;
  setAdmin(userId: string, admin: boolean): Promise<void>;
  setSuspended(userId: string, suspended: boolean): Promise<void>;
  reports(cursor?: string): Promise<Page<AdminReportDto>>;
  resolveReport(reportId: string, action: ResolveReportAction): Promise<void>;
  actions(cursor?: string): Promise<Page<AdminActionDto>>;
  createTeamAccount(input: CreateTeamAccountInput): Promise<AdminUserDto>;
}

export interface Services {
  auth: AuthService;
  me: MeService;
  users: UserService;
  deeds: DeedService;
  comments: CommentService;
  notifications: NotificationService;
  uploads: UploadService;
  reports: ReportService;
  admin: AdminService;
}

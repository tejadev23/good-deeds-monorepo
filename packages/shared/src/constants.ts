/** Shared between the API, the web app and (later) the Flutter app's codegen. */
export const CATEGORIES = ["environment", "animals", "education", "humanity", "charity", "community"] as const;
export type CategoryKey = (typeof CATEGORIES)[number];

export const API_VERSION = "v1";

export const LIMITS = {
  pageSizeDefault: 20,
  pageSizeMax: 50,
  deedTitle: 120,
  deedDescription: 2000,
  deedImages: 4,
  comment: 500,
  bio: 280,
  name: 60,
  location: 80,
  /** Max new deeds a single person can post per day — slows down spam and farming. */
  deedsPerDay: 5,
  /** Max comments per person per hour. */
  commentsPerHour: 30,
  /** Largest photo a client may upload (Cloudinary free plan caps images at 10 MB). */
  uploadMaxBytes: 10 * 1024 * 1024,
  suggestedDefault: 5,
  suggestedMax: 20,
} as const;

/** Where an uploaded photo will be used. Each kind gets its own Cloudinary folder. */
export const UPLOAD_KINDS = ["deeds", "avatar", "cover"] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

/** Image formats Cloudinary accepts for our signed uploads. */
export const UPLOAD_FORMATS = ["jpg", "png", "webp", "heic"] as const;

export const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9_.]{1,22})[a-z0-9]$/;

/** Usernames that could be mistaken for the platform itself or app routes. */
export const RESERVED_USERNAMES = [
  "admin", "api", "app", "deed", "deeds", "discover", "feed", "help", "challenges", "notifications",
  "saved", "settings", "support", "goodeeds", "gooddeeds", "good_deeds", "official", "team", "u", "me",
  // Fixed API paths under /v1/users/…
  "suggested",
];

export * from "./category";

/** The UI works directly with the API's DTOs from @repo/shared. */
export type {
  CommentDto as Comment,
  DeedDto as Deed,
  DeedImageDto as DeedImage,
  MeDto as Me,
  NotificationDto as AppNotification,
  Page,
  ProfileDto as Profile,
  SuggestedUserDto as SuggestedUser,
  UserSummaryDto as UserSummary,
} from "@repo/shared";

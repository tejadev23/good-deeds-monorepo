import type { Services } from "../contracts";
import { apiAdminService } from "./admin";
import { apiAuthService } from "./auth";
import { apiCommentService } from "./comments";
import { apiDeedService } from "./deeds";
import { apiMeService } from "./me";
import { apiNotificationService } from "./notifications";
import { apiReportService } from "./reports";
import { apiUploadService } from "./uploads";
import { apiUserService } from "./users";

export const apiServices: Services = {
  auth: apiAuthService,
  me: apiMeService,
  users: apiUserService,
  deeds: apiDeedService,
  comments: apiCommentService,
  notifications: apiNotificationService,
  uploads: apiUploadService,
  reports: apiReportService,
  admin: apiAdminService,
};

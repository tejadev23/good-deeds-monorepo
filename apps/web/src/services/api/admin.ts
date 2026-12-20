import type { AdminActionDto, AdminOverviewDto, AdminReportDto, AdminUserDto, Page } from "@repo/shared";

import type { AdminService } from "../contracts";
import { api } from "./http";

export const apiAdminService: AdminService = {
  overview: () => api.get<AdminOverviewDto>("/admin/overview"),
  users: (filters, cursor) =>
    api.get<Page<AdminUserDto>>("/admin/users", { ...filters, team: filters.team === undefined ? undefined : String(filters.team), cursor }),
  setAdmin: (userId, admin) => api.toggle(`/admin/users/${userId}/admin`, admin),
  setSuspended: (userId, suspended) => api.toggle(`/admin/users/${userId}/suspend`, suspended),
  reports: (cursor) => api.get<Page<AdminReportDto>>("/admin/reports", { cursor }),
  resolveReport: async (reportId, action) => {
    await api.post(`/admin/reports/${reportId}/resolve`, { action });
  },
  actions: (cursor) => api.get<Page<AdminActionDto>>("/admin/actions", { cursor }),
  createTeamAccount: (input) => api.post<AdminUserDto>("/admin/team-accounts", input),
};

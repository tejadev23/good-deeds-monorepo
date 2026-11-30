import type { NotificationDto, Page } from "@repo/shared";

import type { NotificationService } from "../contracts";
import { api, seg } from "./http";

export const apiNotificationService: NotificationService = {
  list: (cursor) => api.get<Page<NotificationDto>>("/notifications", { cursor }),
  unreadCount: async () => (await api.get<{ count: number }>("/notifications/unread-count")).count,
  markRead: async (id) => {
    await api.post(`/notifications/${seg(id)}/read`);
  },
  markAllRead: async () => {
    await api.post("/notifications/read-all");
  },
};

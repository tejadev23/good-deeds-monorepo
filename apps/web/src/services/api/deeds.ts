import type { DeedDto, Page } from "@repo/shared";

import type { DeedService } from "../contracts";
import { api, seg } from "./http";

export const apiDeedService: DeedService = {
  list: (params, cursor) => api.get<Page<DeedDto>>("/deeds", { ...params, cursor }),
  get: (id) => api.get<DeedDto>(`/deeds/${seg(id)}`),
  create: (input) => api.post<DeedDto>("/deeds", input),
  remove: (id) => api.delete(`/deeds/${seg(id)}`),
  ripples: (id, cursor) => api.get<Page<DeedDto>>(`/deeds/${seg(id)}/ripples`, { cursor }),
  setLiked: (id, on) => api.toggle(`/deeds/${seg(id)}/like`, on),
  setSaved: (id, on) => api.toggle(`/deeds/${seg(id)}/save`, on),
  setConfirmed: (id, on) => api.toggle(`/deeds/${seg(id)}/confirm`, on),
};

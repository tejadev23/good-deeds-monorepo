import type { Page, ProfileDto, SuggestedUserDto, UserSummaryDto } from "@repo/shared";

import type { UserService } from "../contracts";
import { api, seg } from "./http";

export const apiUserService: UserService = {
  profile: (username) => api.get<ProfileDto>(`/users/${seg(username)}`),
  followers: (username, cursor) => api.get<Page<UserSummaryDto>>(`/users/${seg(username)}/followers`, { cursor }),
  following: (username, cursor) => api.get<Page<UserSummaryDto>>(`/users/${seg(username)}/following`, { cursor }),
  search: (q, cursor) => api.get<Page<UserSummaryDto>>("/users", { q, cursor }),
  suggested: async (limit) => (await api.get<Page<SuggestedUserDto>>("/users/suggested", { limit })).items,
  setFollowing: (username, on) => api.toggle(`/users/${seg(username)}/follow`, on),
  setVouched: (username, on) => api.toggle(`/users/${seg(username)}/vouch`, on),
  setBlocked: (username, on) => api.toggle(`/users/${seg(username)}/block`, on),
};

import type { DeedDto, MeDto, Page } from "@repo/shared";

import type { MeService, UsernameAvailability } from "../contracts";
import { api } from "./http";

export const apiMeService: MeService = {
  get: () => api.get<MeDto>("/me"),
  usernameAvailable: (username) => api.get<UsernameAvailability>("/me/username-available", { username }),
  onboard: (input) => api.post<MeDto>("/me/onboarding", input),
  update: (input) => api.patch<MeDto>("/me", input),
  saved: (cursor) => api.get<Page<DeedDto>>("/me/saved", { cursor }),
};

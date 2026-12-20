import type { CommentDto, Page } from "@repo/shared";

import type { CommentService } from "../contracts";
import { api, seg } from "./http";

export const apiCommentService: CommentService = {
  list: (deedId, cursor) => api.get<Page<CommentDto>>(`/deeds/${seg(deedId)}/comments`, { cursor }),
  add: (deedId, text) => api.post<CommentDto>(`/deeds/${seg(deedId)}/comments`, { text }),
  remove: (commentId) => api.delete(`/comments/${seg(commentId)}`),
};

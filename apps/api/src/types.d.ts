import type { User } from "@repo/database";

declare global {
  namespace Express {
    interface Request {
      /** Set by `authenticate` when a valid token was sent. */
      user?: User;
      /** The admin behind the request when `user` is a team account they're acting as (`X-Act-As`). */
      actor?: User;
    }
  }
}

export {};

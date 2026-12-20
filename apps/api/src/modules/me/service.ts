import type { Database, User } from "@repo/database";
import type { UpdateProfileInput } from "@repo/shared";
import type { Env } from "../../config/env";
import { assertOwnImage } from "../../lib/cloudinary";

/**
 * New avatar/cover photos must be the person's own Cloudinary uploads (send the
 * upload's `secure_url`). `null` clears a photo, and an unchanged URL — such as
 * the Google photo set at sign-up — passes through so whole-form saves work.
 */
export async function updateProfile(db: Database, env: Env, me: User, input: UpdateProfileInput) {
  for (const field of ["avatarUrl", "coverUrl"] as const) {
    const url = input[field];
    if (url && url !== me[field]) assertOwnImage(env, me.firebaseUid, { url });
  }
  return db.user.update({ where: { id: me.id }, data: input });
}

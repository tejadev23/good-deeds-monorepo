import { Router } from "express";
import { uploadSignSchema } from "@repo/shared";
import type { AppContext } from "../../context";
import { signUpload } from "../../lib/cloudinary";
import { currentUser, requireMember } from "../../middleware/auth";
import { parse } from "../../lib/validate";

export function uploadsRouter({ env }: AppContext) {
  const router = Router();

  /** Signed params for one direct-to-Cloudinary upload into the caller's own folder. */
  router.post("/sign", requireMember, (req, res) => {
    const { kind } = parse(uploadSignSchema, req.body);
    res.json(signUpload(env, currentUser(req).firebaseUid, kind));
  });

  return router;
}

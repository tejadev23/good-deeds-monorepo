import { Router } from "express";
import { z } from "zod";
import { paginationSchema } from "@repo/shared";
import type { AppContext } from "../../context";
import { currentUser, requireAdmin } from "../../middleware/auth";
import { idParam } from "../../lib/http";
import { parse } from "../../lib/validate";
import { listOpenReports, resolveReport } from "./reports";

const resolveSchema = z.object({
  action: z.enum(["dismiss", "hide_deed", "remove_comment", "suspend_user"]),
});

/** Mounted at /v1/admin — moderation for the small founding team. */
export function adminRouter({ db }: AppContext) {
  const router = Router();
  router.use(requireAdmin);

  router.get("/reports", async (req, res) => {
    const { cursor, limit } = parse(paginationSchema, req.query);
    res.json(await listOpenReports(db, cursor, limit));
  });

  router.post("/reports/:id/resolve", async (req, res) => {
    const { action } = parse(resolveSchema, req.body);
    await resolveReport(db, currentUser(req).id, idParam(req), action);
    res.status(204).end();
  });

  return router;
}

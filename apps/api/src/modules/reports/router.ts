import { Router } from "express";
import { reportSchema } from "@repo/shared";
import type { AppContext } from "../../context";
import { currentUser, requireMember } from "../../middleware/auth";
import { parse } from "../../lib/validate";

/** Mounted at /v1/reports — anyone signed in can flag content. */
export function reportsRouter({ db }: AppContext) {
  const router = Router();
  router.post("/", requireMember, async (req, res) => {
    const me = currentUser(req);
    const input = parse(reportSchema, req.body);
    // One report per person per item; re-reporting just updates the reason.
    await db.report.upsert({
      where: { reporterId_targetType_targetId: { reporterId: me.id, targetType: input.targetType, targetId: input.targetId } },
      update: { reason: input.reason, details: input.details ?? null, status: "OPEN" },
      create: { ...input, reporterId: me.id },
    });
    res.status(202).json({ received: true });
  });
  return router;
}

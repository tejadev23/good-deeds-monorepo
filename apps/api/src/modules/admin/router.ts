import { Router } from "express";
import { adminActionsQuerySchema, adminUsersQuerySchema, createTeamAccountSchema, paginationSchema, resolveReportSchema } from "@repo/shared";
import type { AppContext } from "../../context";
import { currentUser, requireAdmin } from "../../middleware/auth";
import { idParam } from "../../lib/http";
import { parse } from "../../lib/validate";
import { listAdminActions } from "./actions";
import { overviewMetrics } from "./overview";
import { listOpenReports, resolveReport } from "./reports";
import { createTeamAccount } from "./team";
import { listUsers, setAdminRole, setSuspended } from "./users";

/** Mounted at /v1/admin — running the platform. Every action is logged (see log.ts). */
export function adminRouter({ db }: AppContext) {
  const router = Router();
  router.use(requireAdmin);

  router.get("/overview", async (_req, res) => {
    res.json(await overviewMetrics(db));
  });

  router.get("/users", async (req, res) => {
    res.json(await listUsers(db, parse(adminUsersQuerySchema, req.query)));
  });

  router.put("/users/:id/admin", async (req, res) => {
    await setAdminRole(db, currentUser(req), idParam(req), true);
    res.status(204).end();
  });

  router.delete("/users/:id/admin", async (req, res) => {
    await setAdminRole(db, currentUser(req), idParam(req), false);
    res.status(204).end();
  });

  router.put("/users/:id/suspend", async (req, res) => {
    await setSuspended(db, currentUser(req), idParam(req), true);
    res.status(204).end();
  });

  router.delete("/users/:id/suspend", async (req, res) => {
    await setSuspended(db, currentUser(req), idParam(req), false);
    res.status(204).end();
  });

  router.post("/team-accounts", async (req, res) => {
    res.status(201).json(await createTeamAccount(db, currentUser(req), parse(createTeamAccountSchema, req.body)));
  });

  router.get("/reports", async (req, res) => {
    const { cursor, limit } = parse(paginationSchema, req.query);
    res.json(await listOpenReports(db, cursor, limit));
  });

  router.post("/reports/:id/resolve", async (req, res) => {
    const { action } = parse(resolveReportSchema, req.body);
    await resolveReport(db, currentUser(req).id, idParam(req), action);
    res.status(204).end();
  });

  router.get("/actions", async (req, res) => {
    res.json(await listAdminActions(db, parse(adminActionsQuerySchema, req.query)));
  });

  return router;
}

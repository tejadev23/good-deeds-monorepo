import type { Request, Response } from "express";
import { z } from "zod";
import { ACT_AS_HEADER } from "@repo/shared";
import type { AppContext } from "../context";
import { badRequest, forbidden } from "../lib/errors";
import { logAdminAction } from "../modules/admin/log";

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const teamId = z.uuid();

/**
 * `X-Act-As: <team account id>` lets an admin act as one of the team's house
 * accounts. The request then runs as that account (`req.user`), with the admin
 * kept in `req.actor`. Every write made this way is logged as ACT_AS with its
 * outcome, before the response ends: serverless hosts may freeze the process
 * right after it. Returns an error to pass on, if any.
 */
export async function applyActAs(ctx: AppContext, req: Request, res: Response): Promise<Error | undefined> {
  const header = req.get(ACT_AS_HEADER);
  if (header === undefined || !req.user) return undefined;

  const admin = req.user;
  if (admin.role !== "ADMIN") return forbidden("Only admins can act as a team account");
  const parsed = teamId.safeParse(header.trim());
  if (!parsed.success) return badRequest("X-Act-As must be a team account id");

  const team = await ctx.db.user.findUnique({ where: { id: parsed.data } });
  if (!team?.isTeam) return forbidden("You can only act as a team account");
  if (team.status === "SUSPENDED") return forbidden("That team account is suspended");

  req.actor = admin;
  req.user = team;

  if (!READ_METHODS.has(req.method)) {
    const path = req.originalUrl.split("?")[0] ?? req.originalUrl;
    const end = res.end.bind(res) as (...args: unknown[]) => Response;
    res.end = ((...args: unknown[]) => {
      logAdminAction(ctx.db, {
        actorId: admin.id,
        action: "ACT_AS",
        targetType: "USER",
        targetId: team.id,
        details: { method: req.method, path, status: res.statusCode, username: team.username },
      })
        .catch((error: unknown) => ctx.logger.error({ err: error }, "failed to log ACT_AS"))
        .finally(() => end(...args));
      return res;
    }) as typeof res.end;
  }
  return undefined;
}

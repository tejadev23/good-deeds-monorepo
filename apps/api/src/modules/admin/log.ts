import type { Database, Prisma } from "@repo/database";
import type { AdminActionType, AdminTargetType } from "@repo/shared";

export interface AdminActionInput {
  /** null for the CLI. */
  actorId: string | null;
  action: AdminActionType;
  targetType?: AdminTargetType;
  targetId?: string;
  details?: Prisma.InputJsonObject;
}

/** Works with the client or inside a transaction, so the log commits with the change. */
type Db = Pick<Database, "adminAction">;

/** Appends to the admin action log. Call it for every admin action. */
export function logAdminAction(db: Db, input: AdminActionInput) {
  return db.adminAction.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      details: input.details ?? {},
    },
  });
}

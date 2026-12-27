import { randomUUID } from "node:crypto";
import type { Database, User } from "@repo/database";
import type { AdminUserDto, CreateTeamAccountInput } from "@repo/shared";
import { conflict } from "../../lib/errors";
import { logAdminAction } from "./log";
import { findAdminUser } from "./users";

/**
 * Creates a team (house) account. It can never sign in: its Firebase uid and
 * email are placeholders no token can match (`.invalid` is a reserved TLD).
 * Admins post as it with `X-Act-As`.
 */
export async function createTeamAccount(db: Database, admin: User, input: Required<CreateTeamAccountInput>): Promise<AdminUserDto> {
  const taken = await db.user.findUnique({ where: { username: input.username }, select: { id: true } });
  if (taken) throw conflict("That username is taken");

  const placeholder = `team-${randomUUID()}`;
  const team = await db.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        ...input,
        firebaseUid: placeholder,
        email: `${placeholder}@team.invalid`,
        isTeam: true,
        onboardedAt: new Date(),
      },
    });
    await logAdminAction(tx, {
      actorId: admin.id,
      action: "CREATE_TEAM_ACCOUNT",
      targetType: "USER",
      targetId: created.id,
      details: { username: created.username, name: created.name },
    });
    return created;
  });
  return findAdminUser(db, team.id);
}

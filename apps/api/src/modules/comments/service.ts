import type { Database, User } from "@repo/database";
import { forbidden } from "../../lib/errors";
import { logAdminAction } from "../admin/log";

interface CommentToDelete {
  id: string;
  authorId: string;
  text: string;
  deed: { authorId: string };
}

/** The commenter, the deed's author (their space) or an admin may remove a comment. Admin removals are logged. */
export async function deleteComment(db: Database, me: User, comment: CommentToDelete) {
  const ownSpace = comment.authorId === me.id || comment.deed.authorId === me.id;
  if (!ownSpace && me.role !== "ADMIN") throw forbidden();
  await db.$transaction(async (tx) => {
    await tx.comment.update({ where: { id: comment.id }, data: { deletedAt: new Date() } });
    if (!ownSpace) {
      await logAdminAction(tx, {
        actorId: me.id,
        action: "DELETE_COMMENT",
        targetType: "COMMENT",
        targetId: comment.id,
        details: { text: comment.text.slice(0, 200) },
      });
    }
  });
}

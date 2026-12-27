import { UserAvatar } from "@/components/common/UserAvatar";
import { actionSummary } from "@/lib/admin-text";
import { formatDate, formatRelativeTime } from "@/lib/format";
import type { AdminAction } from "@/types";

const CLI_ACTOR = { name: "Command line", avatarUrl: null };

export function AdminActionRow({ action }: { action: AdminAction }) {
  const actor = action.actor ?? CLI_ACTOR;
  return (
    <div className="flex items-start gap-3 px-3 py-3">
      <UserAvatar user={actor} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <span className="font-semibold">{action.actor ? `@${action.actor.username}` : actor.name}</span> {actionSummary(action)}
        </p>
        <p className="text-xs text-muted-foreground" title={formatDate(action.createdAt, "d MMM yyyy, HH:mm")}>
          {formatRelativeTime(action.createdAt)}
        </p>
      </div>
    </div>
  );
}

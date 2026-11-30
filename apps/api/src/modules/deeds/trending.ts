import type { Database } from "@repo/database";
import type { DeedDto, FeedQuery, Page } from "@repo/shared";
import { badRequest } from "../../lib/errors";
import { deedInclude, toDeedDto } from "../../lib/serializers";
import { feedWhere } from "./service";

const TRENDING_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_OFFSET = 10_000;

/** Trending pages use the position in the ranking as their cursor ("20", "40"…). */
function offsetFromCursor(cursor: string | undefined) {
  if (cursor === undefined) return 0;
  const offset = /^\d+$/.test(cursor) ? Number(cursor) : NaN;
  if (!(offset <= MAX_OFFSET)) throw badRequest("Invalid cursor");
  return offset;
}

/**
 * Deeds ranked by likes + comments received in the last 7 days (newest first
 * on ties), honouring the same visibility rules and filters as the feed.
 * The ranking moves as people react, so a later page may repeat or skip a deed.
 */
export async function trendingFeed(db: Database, viewerId: string | undefined, query: FeedQuery): Promise<Page<DeedDto>> {
  const offset = offsetFromCursor(query.cursor);
  const since = new Date(Date.now() - TRENDING_WINDOW_MS);

  const [likes, comments] = await Promise.all([
    db.like.groupBy({ by: ["deedId"], where: { createdAt: { gte: since } }, _count: { deedId: true } }),
    db.comment.groupBy({ by: ["deedId"], where: { createdAt: { gte: since }, deletedAt: null }, _count: { deedId: true } }),
  ]);
  const scores = new Map<string, number>();
  for (const row of [...likes, ...comments]) scores.set(row.deedId, (scores.get(row.deedId) ?? 0) + row._count.deedId);
  if (scores.size === 0) return { items: [], nextCursor: null };

  const where = { AND: [await feedWhere(db, viewerId, query), { id: { in: [...scores.keys()] } }] };
  const ranked = (await db.deed.findMany({ where, select: { id: true, createdAt: true } })).sort(
    (a, b) =>
      (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) ||
      b.createdAt.getTime() - a.createdAt.getTime() ||
      b.id.localeCompare(a.id),
  );

  const pageIds = ranked.slice(offset, offset + query.limit).map((deed) => deed.id);
  const rows = await db.deed.findMany({
    where: { AND: [where, { id: { in: pageIds } }] },
    include: deedInclude(viewerId),
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const items = pageIds.flatMap((id) => {
    const row = byId.get(id);
    return row ? [toDeedDto(row, viewerId)] : [];
  });
  const next = offset + query.limit;
  return { items, nextCursor: next < ranked.length ? String(next) : null };
}

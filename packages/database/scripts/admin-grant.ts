/**
 * Makes an existing account an admin: `pnpm admin:grant <email>`.
 *
 * This is the only way to create the first admin (the website can't, and
 * ADMIN_EMAILS only applies on first sign-in). Works against whatever
 * DATABASE_URL points at, including production, so it prints the host first.
 * The person must have signed in to the app at least once.
 */
import "dotenv/config";

import { createPrismaClient } from "../src/index";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || !email.includes("@")) throw new Error("Usage: pnpm admin:grant <email>");

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL isn't set.");
  console.log(`Database: ${new URL(url).host}${new URL(url).pathname}`);

  const db = createPrismaClient(url);
  try {
    const user = await db.user.findUnique({ where: { email }, select: { id: true, username: true, role: true, status: true, isTeam: true } });
    if (!user) throw new Error(`No account for ${email}. Sign in to the app once with that email, then run this again.`);
    if (user.isTeam) throw new Error("Team accounts can't be admins.");
    if (user.status === "SUSPENDED") throw new Error("That account is suspended. Unsuspend it first.");
    if (user.role === "ADMIN") {
      console.log(`${email} is already an admin.`);
      return;
    }
    await db.$transaction([
      db.user.update({ where: { id: user.id }, data: { role: "ADMIN" } }),
      db.adminAction.create({
        data: { actorId: null, action: "GRANT_ADMIN", targetType: "USER", targetId: user.id, details: { via: "cli", username: user.username } },
      }),
    ]);
    console.log(`${email}${user.username ? ` (@${user.username})` : ""} is now an admin.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

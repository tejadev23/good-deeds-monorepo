import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Migrations need a direct connection: hosted Postgres (Neon) gives a pooled DATABASE_URL and a direct _UNPOOLED one.
  // `prisma generate` doesn't need a database, so don't fail when it's unset (e.g. in CI builds).
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "postgresql://localhost:5432/unset" },
});

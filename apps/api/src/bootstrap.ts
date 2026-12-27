import { createPrismaClient } from "@repo/database";
import { pino } from "pino";
import { createApp } from "./app";
import { loadEnv } from "./config/env";
import { createFirebaseVerifier } from "./lib/auth-verifier";

/** Builds the app from the environment. Shared by the server (index.ts) and the Vercel function (vercel.ts). */
export function bootstrap() {
  const env = loadEnv();
  const logger = pino({
    level: env.NODE_ENV === "production" ? "info" : "debug",
    ...(env.NODE_ENV === "development" ? { transport: { target: "pino-pretty" } } : {}),
  });
  const db = createPrismaClient(env.DATABASE_URL);
  const app = createApp({ env, db, logger, verifier: createFirebaseVerifier(env) });
  return { env, logger, db, app };
}

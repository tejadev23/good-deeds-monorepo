import { bootstrap } from "./bootstrap";

const { env, logger, db, app } = bootstrap();

const server = app.listen(env.PORT, () => {
  logger.info(`API listening on http://localhost:${env.PORT}`);
  if (env.FIREBASE_AUTH_EMULATOR_HOST) logger.info(`Using Firebase Auth emulator at ${env.FIREBASE_AUTH_EMULATOR_HOST}`);
});

function shutdown() {
  server.close(() => {
    void db.$disconnect().finally(() => process.exit(0));
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

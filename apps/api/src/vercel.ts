import { bootstrap } from "./bootstrap";

/** Vercel function entry: the Express app is itself a `(req, res)` handler. Bundled by tsup.vercel.config.ts. */
export default bootstrap().app;

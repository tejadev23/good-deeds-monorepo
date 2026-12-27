import { mkdir, writeFile } from "node:fs/promises";
import { defineConfig } from "tsup";

const OUTPUT = ".vercel/output";
const FUNCTION = `${OUTPUT}/functions/index.func`;

/**
 * Bundles the whole API, npm packages included, into one Vercel function using
 * the Build Output API (https://vercel.com/docs/build-output-api). Vercel
 * doesn't bundle our TypeScript workspace packages for us.
 */
export default defineConfig({
  entry: { index: "src/vercel.ts" },
  format: ["esm"],
  platform: "node",
  target: "node22",
  outDir: FUNCTION,
  clean: true,
  noExternal: [/.*/],
  // Bundled CommonJS packages still need `require`, `__filename` and `__dirname`.
  banner: {
    js: [
      'import { createRequire as __cr } from "node:module";',
      'import { fileURLToPath as __fu } from "node:url";',
      'import { dirname as __dn } from "node:path";',
      "const require = __cr(import.meta.url); const __filename = __fu(import.meta.url); const __dirname = __dn(__filename);",
    ].join("\n"),
  },
  async onSuccess() {
    const json = (path: string, value: unknown) => writeFile(path, JSON.stringify(value, null, 2));
    await mkdir(FUNCTION, { recursive: true });
    await json(`${FUNCTION}/package.json`, { type: "module" });
    await json(`${FUNCTION}/.vc-config.json`, {
      runtime: "nodejs22.x",
      handler: "index.js",
      launcherType: "Nodejs",
      shouldAddHelpers: false,
      maxDuration: 30,
      regions: ["sin1"], // Singapore: next to the database, close to India
    });
    // Every path goes to the one function; Express does the routing.
    await json(`${OUTPUT}/config.json`, { version: 3, routes: [{ src: "/.*", dest: "/" }] });
  },
});

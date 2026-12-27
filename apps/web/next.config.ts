import type { NextConfig } from "next";

/**
 * STATIC_EXPORT=true builds a fully static site into `out/` (used for GitHub Pages).
 * NEXT_PUBLIC_BASE_PATH serves it from a sub-folder, e.g. /Good-deeds-app.
 * Without them, the app builds normally for `next start` or Vercel.
 */
const isStaticExport = process.env.STATIC_EXPORT === "true";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

/** Without these the app falls back to localhost and the Auth emulator, so never deploy without them. */
const REQUIRED_ON_VERCEL = [
  "NEXT_PUBLIC_API_URL",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
];
if (process.env.VERCEL) {
  const missing = REQUIRED_ON_VERCEL.filter((name) => !process.env[name]);
  if (missing.length > 0) throw new Error(`Set these in the Vercel project first: ${missing.join(", ")}`);
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@repo/shared"],
  ...(isStaticExport && {
    output: "export",
    trailingSlash: true,
    images: { unoptimized: true },
  }),
  ...(basePath && { basePath }),
};

export default nextConfig;

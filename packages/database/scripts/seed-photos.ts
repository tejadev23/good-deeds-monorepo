/**
 * DEV ONLY — puts sample photos into seed people's Cloudinary folders for
 * `pnpm db:seed`. Uses the API's Cloudinary settings (apps/api/.env), the
 * same folder layout and the same signature as real uploads, so the photos
 * pass the API's ownership check. Cloudinary fetches each photo from the
 * Unsplash CDN itself (free licence, https://unsplash.com/license); nothing
 * is downloaded here. Fixed public ids + overwrite=false make re-runs cheap.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "dotenv";

export interface SeedPhoto {
  storagePath: string;
  url: string;
  width: number | null;
  height: number | null;
}

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

const UNSPLASH = (photoId: string) => `https://images.unsplash.com/${photoId}?auto=format&q=80&w=1600`;

/** Cloudinary settings from the environment or apps/api/.env; null when not configured. */
export function cloudinaryConfig(): CloudinaryConfig | null {
  const apiEnvPath = fileURLToPath(new URL("../../../apps/api/.env", import.meta.url));
  const fromFile = existsSync(apiEnvPath) ? parse(readFileSync(apiEnvPath)) : {};
  const get = (key: string) => process.env[key] ?? fromFile[key];
  const cloudName = get("CLOUDINARY_CLOUD_NAME");
  const apiKey = get("CLOUDINARY_API_KEY");
  const apiSecret = get("CLOUDINARY_API_SECRET");
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

function sign(params: Record<string, string>, secret: string) {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(payload + secret).digest("hex");
}

/**
 * Uploads (or reuses) one Unsplash photo as `gd/users/<uid>/<kind>/seed-<name>`.
 * Returns null and warns if Cloudinary refuses, so a flaky photo never breaks the seed.
 */
export async function seedPhoto(config: CloudinaryConfig, firebaseUid: string, kind: "deeds" | "avatar", name: string, photoId: string): Promise<SeedPhoto | null> {
  const folder = `gd/users/${firebaseUid}/${kind}`;
  const params = {
    asset_folder: folder,
    overwrite: "false",
    public_id: `${folder}/seed-${name}`,
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  const form = new FormData();
  form.append("file", UNSPLASH(photoId));
  for (const [key, value] of Object.entries(params)) form.append(key, value);
  form.append("api_key", config.apiKey);
  form.append("signature", sign(params, config.apiSecret));

  const response = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`, { method: "POST", body: form });
  const body = (await response.json()) as { public_id?: string; secure_url?: string; width?: number; height?: number; error?: { message: string } };
  if (!response.ok || !body.public_id || !body.secure_url) {
    console.warn(`  photo ${name} skipped: ${body.error?.message ?? response.status}`);
    return null;
  }
  return { storagePath: body.public_id, url: body.secure_url, width: body.width ?? null, height: body.height ?? null };
}

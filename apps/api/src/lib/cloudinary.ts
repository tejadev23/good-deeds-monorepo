import { createHash } from "node:crypto";
import { LIMITS, UPLOAD_FORMATS, type UploadKind, type UploadSignatureDto } from "@repo/shared";
import type { Env } from "../config/env";
import { forbidden, unavailable } from "./errors";

/** Cloudinary rejects signed requests whose timestamp is more than an hour old. */
const SIGNATURE_TTL_SECONDS = 60 * 60;

/** Only these characters ever appear in public ids we hand out. */
const SAFE_PUBLIC_ID = /^[A-Za-z0-9_\-/]+$/;

/** Applied before storing, so the original file is never kept: an upright JPEG of at most 2048px. */
const STORE_AS = "c_limit,f_jpg,h_2048,w_2048";

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

function config(env: Env): CloudinaryConfig {
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret } = env;
  if (!cloudName || !apiKey || !apiSecret) throw unavailable("Photo uploads aren't configured on this server");
  return { cloudName, apiKey, apiSecret };
}

/**
 * Every person's uploads live under this folder. Ownership checks compare against it.
 * Photo URLs are public, so it uses our own user id, never the Firebase uid.
 */
export const userUploadPrefix = (userId: string) => `gd/users/${userId}/`;

/**
 * Cloudinary's signature: sort the params, join as `key=value&…`, append the
 * secret, SHA-1. Every param the client sends (except file, api_key,
 * cloud_name and resource_type) must be signed, so the folder, public id
 * prefix and formats can't be changed by the client.
 */
export function cloudinarySignature(params: Record<string, string | number>, apiSecret: string) {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(payload + apiSecret).digest("hex");
}

/**
 * Our Cloudinary account uses dynamic folder mode, where the Media Library
 * folder (`asset_folder`) and the public id are independent and `folder` must
 * not be used. We set both to the person's folder: `asset_folder` keeps the
 * Media Library tidy, `public_id_prefix` makes the public id start with it so
 * `assertOwnImage` can check ownership from the URL alone.
 *
 * `transformation` makes Cloudinary store a converted JPEG instead of the original
 * file (its `format` param doesn't: tested, HEIC stayed HEIC). Browsers that
 * can't read HEIC send it untouched, and the original, which is public, would
 * keep the phone's metadata, including where the photo was taken.
 */
export function signUpload(env: Env, userId: string, kind: UploadKind, now = Date.now()): UploadSignatureDto {
  const { cloudName, apiKey, apiSecret } = config(env);
  const folder = `${userUploadPrefix(userId)}${kind}`;
  const signed = {
    allowed_formats: UPLOAD_FORMATS.join(","),
    asset_folder: folder,
    public_id_prefix: folder,
    timestamp: Math.floor(now / 1000),
    transformation: STORE_AS,
  };
  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    cloudName,
    params: { ...signed, api_key: apiKey, signature: cloudinarySignature(signed, apiSecret) },
    allowedFormats: [...UPLOAD_FORMATS],
    maxFileBytes: LIMITS.uploadMaxBytes,
    expiresIn: SIGNATURE_TTL_SECONDS,
  };
}

/**
 * Extracts the public id from an untransformed Cloudinary delivery URL
 * (`https://res.cloudinary.com/<cloud>/image/upload/v123/<public_id>.<ext>`),
 * or null if the URL is anything else.
 */
export function publicIdFromUrl(url: string, cloudName: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || parsed.host !== "res.cloudinary.com" || parsed.search || parsed.hash) return null;
  const base = `/${cloudName}/image/upload/`;
  if (!parsed.pathname.startsWith(base)) return null;
  const rest = parsed.pathname.slice(base.length).replace(/^v\d+\//, "");
  const publicId = rest.replace(/\.[A-Za-z0-9]+$/, "");
  return SAFE_PUBLIC_ID.test(publicId) ? publicId : null;
}

/**
 * Throws unless the photo was uploaded into this person's own folder on our
 * Cloudinary cloud. When `storagePath` is given it must match the URL exactly,
 * so nobody can pair their own path with someone else's image.
 */
export function assertOwnImage(env: Env, userId: string, image: { url: string; storagePath?: string }) {
  const { cloudName } = config(env);
  const publicId = publicIdFromUrl(image.url, cloudName);
  const ownPrefix = userUploadPrefix(userId);
  const pathMatches = image.storagePath === undefined || image.storagePath === publicId;
  if (!publicId || !publicId.startsWith(ownPrefix) || publicId.split("/").includes("..") || !pathMatches) {
    throw forbidden("Photos must be uploaded from your own account");
  }
}

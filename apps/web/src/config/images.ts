/**
 * Decorative photography (free-licence Unsplash, https://unsplash.com/license),
 * hot-linked from the Unsplash CDN. `SmartImage` shows a branded fallback if unavailable.
 */
const UNSPLASH_BASE = "https://images.unsplash.com";

export function unsplash(photoId: string, width = 1080, height?: number): string {
  const size = height ? `&w=${width}&h=${height}&fit=crop` : `&w=${width}`;
  return `${UNSPLASH_BASE}/${photoId}?auto=format&q=75${size}`;
}

/** Volunteers planting a sapling — the sign-in page hero. */
export const LOGIN_HERO_PHOTO = "photo-1598335624134-5bceb5de202d";

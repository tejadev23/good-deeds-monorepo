const UPLOAD_SEGMENT = "/image/upload/";

/**
 * A Cloudinary delivery URL resized for display: automatic format and quality,
 * no wider than `width` pixels. Other URLs (e.g. a Google profile photo) pass through.
 */
export function imageUrl(url: string | null | undefined, width: number): string | null {
  if (!url) return null;
  if (!url.startsWith("https://res.cloudinary.com/") || !url.includes(UPLOAD_SEGMENT)) return url;
  return url.replace(UPLOAD_SEGMENT, `${UPLOAD_SEGMENT}f_auto,q_auto,c_limit,w_${Math.round(width)}/`);
}

import { LIMITS } from "@repo/shared";

const MAX_DIMENSION = 2048;
const QUALITY = 0.85;
const HEIC = /\.(heic|heif)$/i;

/** A photo ready to upload, with a local preview URL (revoke it when done). */
export interface PreparedImage {
  blob: Blob;
  previewUrl: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That file doesn't look like an image we can read."));
    img.src = src;
  });
}

function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't prepare that photo."))), "image/jpeg", QUALITY);
  });
}

const isHeic = (file: File) => /image\/hei[cf]/.test(file.type) || HEIC.test(file.name);

/**
 * Shrinks a photo to at most 2048px on its longest side and re-encodes it as
 * JPEG before upload. HEIC files the browser can't decode are uploaded as-is
 * (Cloudinary converts them).
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  if (!file.type.startsWith("image/") && !isHeic(file)) throw new Error("Please choose a photo (JPG, PNG, WebP or HEIC).");

  const sourceUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(sourceUrl);
    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Couldn't prepare that photo.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await toJpeg(canvas);
    URL.revokeObjectURL(sourceUrl);
    return { blob, previewUrl: URL.createObjectURL(blob) };
  } catch (error) {
    if (isHeic(file) && file.size <= LIMITS.uploadMaxBytes) return { blob: file, previewUrl: sourceUrl };
    URL.revokeObjectURL(sourceUrl);
    throw error;
  }
}

export const releaseImage = (image: PreparedImage) => URL.revokeObjectURL(image.previewUrl);

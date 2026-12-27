import type { UploadSignatureDto } from "@repo/shared";

import type { UploadService } from "../contracts";
import { ApiError } from "../errors";
import { api } from "./http";

interface CloudinaryUploadResult {
  public_id: string;
  secure_url: string;
  width?: number;
  height?: number;
}

/** Signs with our API, then posts the file straight to Cloudinary. */
export const apiUploadService: UploadService = {
  async upload(file, kind, actAs) {
    const signature = await api.post<UploadSignatureDto>("/uploads/sign", { kind }, actAs);
    if (file.size > signature.maxFileBytes) {
      throw new ApiError(413, "file_too_large", "That photo is too large — try a smaller one.");
    }

    const form = new FormData();
    form.append("file", file);
    for (const [key, value] of Object.entries(signature.params)) form.append(key, String(value));

    let response: Response;
    try {
      response = await fetch(signature.uploadUrl, { method: "POST", body: form });
    } catch {
      throw new ApiError(0, "network", "The photo didn't upload. Check your connection and try again.");
    }
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      throw new ApiError(response.status, "upload_failed", body?.error?.message ?? "The photo didn't upload. Please try again.");
    }

    const result = (await response.json()) as CloudinaryUploadResult;
    return { storagePath: result.public_id, url: result.secure_url, width: result.width, height: result.height };
  },
};

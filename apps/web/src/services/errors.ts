/** Thrown by the prototype's in-browser mock services (removed once the app runs on the API). */
export class ServiceError extends Error {
  constructor(
    message: string,
    public readonly code: "INVALID_CREDENTIALS" | "NOT_FOUND" | "STORAGE_FULL" | "VALIDATION" | "FORBIDDEN",
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

/**
 * Every failed service call throws this. `code` is the API's error code
 * (`not_found`, `rate_limited`, `onboarding_required`…), `network` when the API
 * couldn't be reached, or an `auth/…` code from Firebase sign-in.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const isApiError = (error: unknown, code?: string): error is ApiError =>
  error instanceof ApiError && (code === undefined || error.code === code);

export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

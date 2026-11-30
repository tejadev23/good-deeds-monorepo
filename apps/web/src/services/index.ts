import { apiServices } from "./api";
import type { Services } from "./contracts";

/** Single switch-point for data access: the `/v1` API, with Firebase for sign-in. */
export const services: Services = apiServices;

export type * from "./contracts";
export { ApiError, errorMessage, isApiError } from "./errors";

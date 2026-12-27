import { ACCOUNT_SUSPENDED, type ApiErrorBody } from "@repo/shared";

import { ENV } from "@/config/env";
import { firebaseAuth } from "@/lib/firebase";

import { ApiError } from "../errors";

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  query?: Record<string, QueryValue>;
  body?: unknown;
  signal?: AbortSignal;
  /** Admins only: run this request as a team account (`X-Act-As`). */
  actAs?: string;
}

const FALLBACK_MESSAGES: Record<number, string> = {
  401: "Your session has expired. Please sign in again.",
  403: "You don't have permission to do that.",
  404: "We couldn't find that.",
  429: "You're going a little fast — try again in a moment.",
};

const suspendedListeners = new Set<() => void>();

/** Calls `listener` whenever the API says the signed-in account is suspended. Returns an unsubscribe. */
export function onAccountSuspended(listener: () => void): () => void {
  suspendedListeners.add(listener);
  return () => suspendedListeners.delete(listener);
}

function buildUrl(path: string, query: RequestOptions["query"]) {
  const url = new URL(`${ENV.apiUrl}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  return url;
}

/** A fresh Firebase ID token for the signed-in person, or null when signed out. */
async function idToken(forceRefresh: boolean): Promise<string | null> {
  const auth = firebaseAuth();
  await auth.authStateReady();
  return auth.currentUser ? auth.currentUser.getIdToken(forceRefresh) : null;
}

async function toApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as Partial<ApiErrorBody> | null;
  const message = body?.error?.message ?? FALLBACK_MESSAGES[response.status] ?? "Something went wrong. Please try again.";
  return new ApiError(response.status, body?.error?.code ?? "http_error", message, body?.error?.details);
}

async function attempt(method: string, path: string, options: RequestOptions, token: string | null, signal = options.signal) {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.actAs) headers["X-Act-As"] = options.actAs;
  try {
    return await fetch(buildUrl(path, options.query), {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "network", "We can't reach Good Deeds right now. Check your connection and try again.");
  }
}

const FIRST_READ_TIMEOUT_MS = 8_000;
const SECOND_READ_TIMEOUT_MS = 20_000;

const withTimeout = (signal: AbortSignal | undefined, ms: number) => AbortSignal.any([AbortSignal.timeout(ms), ...(signal ? [signal] : [])]);

/**
 * Reads that hang or fail to connect are retried once: a stalled connection
 * would otherwise leave the whole page loading. Writes are never repeated.
 */
async function send(method: string, path: string, options: RequestOptions, token: string | null) {
  if (method !== "GET") return attempt(method, path, options, token);
  try {
    return await attempt(method, path, options, token, withTimeout(options.signal, FIRST_READ_TIMEOUT_MS));
  } catch (error) {
    if (!(error instanceof ApiError)) throw error; // cancelled by the caller
    return attempt(method, path, options, token, withTimeout(options.signal, SECOND_READ_TIMEOUT_MS));
  }
}

/**
 * Calls the API with the signed-in person's ID token. A 401 with a token
 * triggers one retry with a force-refreshed token; errors come back as
 * `ApiError` with the API's `{ error: { code, message } }` mapped in.
 */
export async function http<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const token = await idToken(false);
  let response = await send(method, path, options, token);
  if (response.status === 401 && token) {
    response = await send(method, path, options, await idToken(true));
  }
  if (!response.ok) {
    const error = await toApiError(response);
    if (error.code === ACCOUNT_SUSPENDED) suspendedListeners.forEach((listener) => listener());
    throw error;
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  get: <T>(path: string, query?: RequestOptions["query"], signal?: AbortSignal) => http<T>("GET", path, { query, signal }),
  post: <T>(path: string, body?: unknown, actAs?: string) => http<T>("POST", path, { body, actAs }),
  patch: <T>(path: string, body: unknown) => http<T>("PATCH", path, { body }),
  put: (path: string) => http<void>("PUT", path),
  delete: (path: string) => http<void>("DELETE", path),
  /** PUT to add, DELETE to remove — the API's idempotent toggles. */
  toggle: (path: string, on: boolean) => http<void>(on ? "PUT" : "DELETE", path),
};

/** Encodes a path segment such as a username. */
export const seg = (value: string) => encodeURIComponent(value);

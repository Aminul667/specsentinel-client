import { env } from "@/env";

/**
 * The single request function used by every generated API call (orval's
 * "mutator"). It:
 *  - sends the auth cookies (`credentials: "include"`)
 *  - on 401, refreshes the session once and retries the request
 *    (concurrent 401s share one refresh request)
 *  - throws ApiError with the backend's error body on failure
 */

export interface ApiErrorSource {
  path: string;
  message: string;
}

/** Error body returned by specsentinel-server for every failed request. */
export interface ApiErrorBody {
  success: false;
  message: string;
  errorSources: ApiErrorSource[];
  /** Stable code for errors the UI handles specially, e.g. "email_not_verified". */
  code?: string | null;
}

export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody | null;

  constructor(status: number, body: ApiErrorBody | null, fallbackMessage: string) {
    super(body?.message ?? fallbackMessage);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }

  get errorSources(): ApiErrorSource[] {
    return this.body?.errorSources ?? [];
  }

  get code(): string | null {
    return this.body?.code ?? null;
  }
}

/** Used by orval to type errors on generated hooks. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- orval passes the error type here
export type ErrorType<_Error = unknown> = ApiError;

// A 401 from these endpoints means "wrong credentials / bad token",
// not "access token expired", so refreshing would be pointless.
const NO_REFRESH_PATHS = new Set([
  "/v1/auth/login",
  "/v1/auth/signup",
  "/v1/auth/refresh",
  "/v1/auth/logout",
  "/v1/auth/verify-email",
  "/v1/auth/resend-verification",
  "/v1/auth/forgot-password",
  "/v1/auth/reset-password",
]);

let refreshInFlight: Promise<boolean> | null = null;
const sessionExpiredListeners = new Set<() => void>();

/** Called when the session can't be refreshed (the user must sign in again). */
export function onSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
}

function refreshSession(): Promise<boolean> {
  refreshInFlight ??= fetch(`${env.NEXT_PUBLIC_API_URL}/v1/auth/refresh`, {
    method: "POST",
    credentials: "include",
  })
    // 409: another tab refreshed at the same moment; the new cookies are already set
    .then((response) => response.ok || response.status === 409)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

function send(url: string, init: RequestInit): Promise<Response> {
  return fetch(`${env.NEXT_PUBLIC_API_URL}${url}`, { ...init, credentials: "include" });
}

async function readErrorBody(response: Response): Promise<ApiErrorBody | null> {
  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object" && "message" in body) {
      return body as ApiErrorBody;
    }
  } catch {
    // Not JSON (e.g. a proxy error page)
  }
  return null;
}

/** A successful response (after one session refresh on 401); throws ApiError otherwise. */
async function request(url: string, init: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await send(url, init);
  } catch {
    // Network failure, CORS rejection or server down: status 0
    throw new ApiError(0, null, "Can't reach the server. Check your connection and try again.");
  }

  const path = url.split("?")[0] ?? url;
  if (response.status === 401 && !NO_REFRESH_PATHS.has(path)) {
    if (await refreshSession()) {
      response = await send(url, init);
    }
    if (response.status === 401) {
      sessionExpiredListeners.forEach((listener) => listener());
    }
  }

  if (!response.ok) {
    const body = await readErrorBody(response);
    throw new ApiError(response.status, body, `Request failed (${response.status})`);
  }
  return response;
}

export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const response = await request(url, init);
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Downloads a file the API returns (e.g. an export) and saves it as `filename`. */
export async function apiDownload(url: string, filename: string): Promise<void> {
  const blob = await (await request(url, { method: "GET" })).blob();
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Freed once the browser has picked the file up
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export default apiFetch;

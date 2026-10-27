type TokenResolver = () => Promise<string | null>;
type UnauthorizedHandler = () => void;

let resolveToken: TokenResolver = async () => null;
let handleUnauthorized: UnauthorizedHandler = () => undefined;

export function configureApiAuth(options: {
  resolveToken: TokenResolver;
  onUnauthorized: UnauthorizedHandler;
}) {
  resolveToken = options.resolveToken;
  handleUnauthorized = options.onUnauthorized;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  auth?: boolean;
  body?: unknown;
};

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v1"
).replace(/\/$/, "");

function errorMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== "object") return fallback;
  if ("detail" in payload && typeof payload.detail === "string") {
    return payload.detail;
  }
  if ("message" in payload && typeof payload.message === "string") {
    return payload.message;
  }
  return fallback;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { auth = true, body, headers: providedHeaders, ...requestInit } = options;
  const headers = new Headers(providedHeaders);

  if (body !== undefined && !(body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");

  if (auth) {
    const token = await resolveToken();
    if (!token) {
      handleUnauthorized();
      throw new ApiError("Your session has expired. Sign in again.", 401);
    }
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestInit,
      headers,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  } catch (error) {
    throw new ApiError(
      "Threadline could not reach the API. Check the backend connection and try again.",
      0,
      error,
    );
  }

  const payload =
    response.status === 204
      ? undefined
      : await response.json().catch(() => undefined);

  if (!response.ok) {
    if (response.status === 401 && auth) handleUnauthorized();
    throw new ApiError(
      errorMessage(payload, `Request failed with status ${response.status}.`),
      response.status,
      payload,
    );
  }

  return payload as T;
}

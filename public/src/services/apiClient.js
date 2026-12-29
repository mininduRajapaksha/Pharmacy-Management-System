const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/+$/, "");

let accessToken = null;
let refreshRequest = null;

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

const unreachableError = (error) =>
  new ApiError(`Could not reach the pharmacy server: ${error.message}`, 0);

export function setApiAccessToken(token) {
  accessToken = token || null;
}

async function readResponse(response) {
  if (response.status === 204) return null;

  let body;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const validationMessage = Array.isArray(body?.errors)
      ? body.errors.map((issue) => issue.message).filter(Boolean).join(" ")
      : "";
    throw new ApiError(
      validationMessage || body?.message || `Request failed (${response.status})`,
      response.status,
      body?.errors || []
    );
  }

  return body?.data ?? body;
}

async function refreshAccessToken() {
  if (!refreshRequest) {
    refreshRequest = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then(readResponse)
      .then((data) => {
        setApiAccessToken(data.accessToken);
        return data.accessToken;
      })
      .catch((error) => {
        if (error instanceof ApiError && error.status === 401) {
          setApiAccessToken(null);
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("pharmacy:session-expired"));
          }
        }
        throw error instanceof ApiError ? error : unreachableError(error);
      })
      .finally(() => {
        refreshRequest = null;
      });
  }

  return refreshRequest;
}

export async function apiRequest(
  path,
  { method = "GET", body, auth = true, retryOnUnauthorized = true } = {}
) {
  const send = () =>
    fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: "include",
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(auth && accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });

  let response;
  try {
    response = await send();
  } catch (error) {
    throw unreachableError(error);
  }

  if (
    response.status === 401 &&
    auth &&
    retryOnUnauthorized &&
    path !== "/auth/refresh"
  ) {
    try {
      await refreshAccessToken();
    } catch (error) {
      if (error instanceof ApiError && error.status !== 401) throw error;
      throw new ApiError("Your session has expired. Please sign in again.", 401);
    }
    try {
      response = await send();
    } catch (error) {
      throw unreachableError(error);
    }
  }

  try {
    return await readResponse(response);
  } catch (error) {
    if (error instanceof ApiError && error.status === 0) throw error;
    if (error instanceof ApiError) throw error;
    throw new ApiError(error.message, response.status);
  }
}

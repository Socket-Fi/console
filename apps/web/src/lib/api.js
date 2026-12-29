import { API_BASE_URL } from "./config.js";
import { clearSession, getStoredSession, storeSession } from "./auth.js";
export { API_BASE_URL } from "./config.js";
let renewal;

async function renewSession(rejectedToken) {
  if (!renewal) {
    const rotate = async () => {
      const stored = getStoredSession();
      if (stored.accessToken && stored.accessToken !== rejectedToken) return stored.accessToken;
      if (!stored.refreshToken) {
        const error = new Error("Your session has expired. Please sign in again.");
        error.status = 401;
        throw error;
      }
      try {
        const result = await request("/auth/refresh", { method: "POST", body: { refreshToken: stored.refreshToken } });
        // Logout or another login must not be overwritten by an in-flight renewal.
        if (getStoredSession().refreshToken !== stored.refreshToken) {
          const error = new Error("Your session changed. Please sign in again.");
          error.status = 401;
          throw error;
        }
        if (!result?.accessToken || !result?.refreshToken) throw new Error("Session renewal could not be confirmed. Please try again.");
        storeSession(result);
        return result.accessToken;
      } catch (error) {
        if (error.status === 401 && getStoredSession().refreshToken === stored.refreshToken) clearSession();
        throw error;
      }
    };
    // Share renewal within this tab and serialize it across tabs where supported.
    renewal = (globalThis.navigator?.locks
      ? navigator.locks.request(`socketfi-session:${API_BASE_URL}`, rotate)
      : rotate()).finally(() => { renewal = null; });
  }
  return renewal;
}

export async function apiRequest(path, options = {}) {
  try {
    return await request(path, options);
  } catch (error) {
    // Authentication middleware rejects these requests before the operation runs.
    // Never retry network failures, uncertain outcomes, or the refresh endpoint itself.
    if (error.status !== 401 || !options.accessToken || path.startsWith("/auth/refresh") || options.signal?.aborted) throw error;
    const accessToken = await renewSession(options.accessToken);
    return request(path, { ...options, accessToken });
  }
}

async function request(path, options = {}) {
  const { accessToken, body, headers, signal, ...rest } = options;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 20_000);
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  else signal?.addEventListener("abort", abort, { once: true });

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("The result could not be confirmed. Refresh the status before repeating this action.");
    throw new Error("The console API could not be reached. Please check your connection and try again.");
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }

  if (response.status === 204) return null;

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      payload?.error?.message ||
        payload?.message ||
        `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.code = payload?.error?.code;
    const fields = payload?.error?.details?.fieldErrors;
    if (fields && typeof fields === "object" && !Array.isArray(fields)) {
      error.fieldErrors = Object.fromEntries(Object.entries(fields)
        .filter(([, messages]) => Array.isArray(messages) && typeof messages[0] === "string")
        .map(([field, messages]) => [field, messages[0]]));
    }
    throw error;
  }

  return payload?.data ?? payload;
}

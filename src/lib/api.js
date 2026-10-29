export const API_BASE_URL =
  import.meta?.env?.VITE_API_URL ?? "https://console-api.socket.fi/api/v1";
// export const API_BASE_URL =
//   import.meta?.env?.VITE_API_URL ?? "http://localhost:4000/api/v1";

export async function apiRequest(path, options = {}) {
  const { accessToken, body, headers, signal, ...rest } = options;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 20_000);
  if (signal) signal.addEventListener("abort", () => controller.abort(), { once: true });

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
    if (error?.name === "AbortError") throw new Error("The request timed out. Please try again.");
    throw new Error("The console API could not be reached. Please check your connection and try again.");
  } finally {
    window.clearTimeout(timeout);
  }

  if (response.status === 204) return null;

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      payload?.error?.message ||
        payload?.message ||
        `Request failed with status ${response.status}`
    );
  }

  return payload?.data ?? payload;
}

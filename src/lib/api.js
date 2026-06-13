// export const API_BASE_URL =
//   import.meta?.env?.VITE_API_URL ?? "https://console-api.socket.fi/api/v1";
export const API_BASE_URL =
  import.meta?.env?.VITE_API_URL ?? "http://localhost:4000/api/v1";

export async function apiRequest(path, options = {}) {
  const { accessToken, body, headers, ...rest } = options;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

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

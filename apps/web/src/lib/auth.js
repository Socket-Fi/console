import { API_BASE_URL } from "./config.js";
// Never send an existing live session to a local/staging backend.
const scope = encodeURIComponent(API_BASE_URL);
export const ACCESS_TOKEN_KEY = `socketfi_dev_portal_access_token:${scope}`;
export const REFRESH_TOKEN_KEY = `socketfi_dev_portal_refresh_token:${scope}`;

export function getStoredSession() {
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

export const SESSION_EVENT = "socketfi-console-session";

export function storeSession({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function normalizeAccount(account = {}) {
  return {
    id: account.id,
    email: account.email,
    name: account.fullName || account.email || "Developer",
    company: account.companyName || "SocketFi workspace",
    description: account.description || "",
    provider: "email",
    status: account.status,
    onboardingComplete: account.onboardingComplete,
  };
}

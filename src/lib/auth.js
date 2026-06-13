export const ACCESS_TOKEN_KEY = "socketfi_dev_portal_access_token";
export const REFRESH_TOKEN_KEY = "socketfi_dev_portal_refresh_token";

export function getStoredSession() {
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

export function storeSession({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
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

const API_URL = import.meta.env.VITE_SOCKETFI_API_URL ?? "http://localhost:4000/api/v1";

type AppType = "react" | "react-native";

export type SocketFiProject = {
  id: string;
  name: string;
  identifier: string;
  appType: AppType;
  status: "live" | "disabled" | "archived";
  description: string;
  domains: string;
  domainList: string[];
  clientId: string | null;
  secretLast4: string | null;
  createdAt: string;
  updatedAt: string;
};

async function apiFetch(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem("socketfi_access_token");

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.error?.message ?? "Request failed");
  return data;
}

export async function register(input: {
  email: string;
  password: string;
  fullName?: string;
  companyName?: string;
  description?: string;
}) {
  const res = await apiFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });

  localStorage.setItem("socketfi_access_token", res.data.accessToken);
  localStorage.setItem("socketfi_refresh_token", res.data.refreshToken);
  return res.data.account;
}

export async function login(input: { email: string; password: string }) {
  const res = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });

  localStorage.setItem("socketfi_access_token", res.data.accessToken);
  localStorage.setItem("socketfi_refresh_token", res.data.refreshToken);
  return res.data.account;
}

export async function getMe() {
  const res = await apiFetch("/auth/me");
  return res.data.account;
}

export async function createProject(input: {
  name: string;
  identifier: string;
  appType: AppType;
  domains?: string;
  description?: string;
}) {
  const res = await apiFetch("/projects", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return res.data as { project: SocketFiProject; clientSecret: string };
}

export async function listProjects() {
  const res = await apiFetch("/projects");
  return res.data.projects as SocketFiProject[];
}

export async function updateProject(projectId: string, input: Partial<{
  name: string;
  identifier: string;
  appType: AppType;
  domains: string;
  description: string | null;
}>) {
  const res = await apiFetch(`/projects/${projectId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return res.data.project as SocketFiProject;
}

export async function archiveProject(projectId: string) {
  await apiFetch(`/projects/${projectId}`, { method: "DELETE" });
}

export async function rotateSecret(projectId: string) {
  const res = await apiFetch(`/projects/${projectId}/credentials/rotate-secret`, {
    method: "POST",
  });

  return res.data as { clientId: string; clientSecret: string; secretLast4: string };
}

export async function rotateKeys(projectId: string) {
  const res = await apiFetch(`/projects/${projectId}/credentials/rotate-keys`, {
    method: "POST",
  });

  return res.data as { clientId: string; clientSecret: string; secretLast4: string };
}

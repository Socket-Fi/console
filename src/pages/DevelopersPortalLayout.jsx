import { useEffect, useMemo, useState } from "react";
import { Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { Wallet } from "lucide-react";
import { apiRequest } from "../lib/api";
import { clearSession, getStoredSession, normalizeAccount } from "../lib/auth";
import AuthScreen from "./AuthScreen";
import ProfileSetup from "./ProfileSetup";
import Sidebar from "../components/portal/Sidebar";
import Topbar from "../components/portal/Topbar";
import CreateProjectModal from "../components/portal/CreateProjectModal";

function LoadingScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#f4f6fb] px-4 text-slate-900">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2f5be8] text-white">
          <Wallet className="h-5 w-5" />
        </div>
        <p className="mt-4 text-sm font-semibold text-slate-950">
          Loading SocketFi portal...
        </p>
      </div>
    </div>
  );
}

export default function DevelopersPortalLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();

  const [step, setStep] = useState("loading");
  const [signupDraft, setSignupDraft] = useState(null);
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const maxProjects = 5;
  const remaining = maxProjects - projects.length;
  const selectedProject = projects.find(
    (project) => String(project.id) === String(params.projectId)
  );

  async function loadProjects(token = accessToken) {
    if (!token) return;

    try {
      setError("");
      setLoading(true);
      const data = await apiRequest("/projects", {
        method: "GET",
        accessToken: token,
      });
      setProjects(data.projects || []);
    } catch (err) {
      setError(err.message || "Could not load projects");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function bootstrap() {
      const stored = getStoredSession();
      if (!stored.accessToken) {
        setStep("auth");
        return;
      }

      try {
        const data = await apiRequest("/auth/me", {
          method: "GET",
          accessToken: stored.accessToken,
        });
        setUser(normalizeAccount(data.account));
        setAccessToken(stored.accessToken);
        setRefreshToken(stored.refreshToken);
        setStep("dashboard");
        await loadProjects(stored.accessToken);
      } catch {
        clearSession();
        setStep("auth");
      }
    }

    bootstrap();
  }, []);

  useEffect(() => {
    if (step === "dashboard" && accessToken) {
      loadProjects(accessToken);
    }
  }, [accessToken, step]);

  function handleAuthenticatedSession(session) {
    setUser(session.user);
    setAccessToken(session.accessToken);
    setRefreshToken(session.refreshToken);
    setSignupDraft(null);
    setStep("dashboard");
  }

  function handleNeedsOnboarding(data) {
    setAccessToken(data.accessToken);
    setRefreshToken(data.refreshToken);
    setUser(normalizeAccount(data.account));
    setSignupDraft({ email: data.account?.email });
    setStep("profile");
  }

  function handleProfileComplete(profileData) {
    setUser((prev) => ({
      ...prev,
      name: profileData.name || prev?.name,
      company: profileData.company || prev?.company,
      description: profileData.description || prev?.description,
      onboardingComplete: true,
    }));
    setSignupDraft(null);
    setStep("dashboard");
  }

  function updateProject(updated) {
    setProjects((prev) =>
      prev.map((project) => (project.id === updated.id ? updated : project))
    );
  }

  function addProject(project) {
    setProjects((prev) => [project, ...prev]);
    navigate(`/projects/${project.id}`);
  }

  function regenerateSecret(projectId, credentials) {
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId
          ? {
              ...project,
              clientId: credentials.clientId,
              secretLast4: credentials.secretLast4,
            }
          : project
      )
    );
  }

  function regenerateKeys(projectId, credentials) {
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId
          ? {
              ...project,
              clientId: credentials.clientId,
              secretLast4: credentials.secretLast4,
            }
          : project
      )
    );
  }

  async function archiveProject(projectId) {
    const confirmed = window.confirm(
      "Archive this project? It will be removed from your active project list."
    );
    if (!confirmed) return;

    try {
      await apiRequest(`/projects/${projectId}`, {
        method: "DELETE",
        accessToken,
      });
      setProjects((prev) => prev.filter((project) => project.id !== projectId));
      navigate("/");
    } catch (err) {
      alert(err.message || "Could not archive project");
    }
  }

  async function logoutRequest() {
    try {
      if (refreshToken) {
        await apiRequest("/auth/logout", {
          method: "POST",
          body: { refreshToken },
        });
      }
    } catch {
      // Local logout should still succeed if server token is already invalid.
    } finally {
      clearSession();
      logout();
    }
  }

  function logout() {
    setUser(null);
    setAccessToken(null);
    setRefreshToken(null);
    setSignupDraft(null);
    setProjects([]);
    setStep("auth");
    navigate("/");
  }

  const outletContext = useMemo(
    () => ({
      user,
      accessToken,
      refreshToken,
      projects,
      loading,
      error,
      maxProjects,
      remaining,
      selectedProject,
      openCreateProject: () => setModalOpen(true),
      updateProject,
      archiveProject,
      regenerateSecret,
      regenerateKeys,
      reloadProjects: () => loadProjects(accessToken),
    }),
    [
      accessToken,
      refreshToken,
      user,
      projects,
      loading,
      error,
      remaining,
      selectedProject,
    ]
  );

  if (step === "loading") return <LoadingScreen />;

  if (step === "profile") {
    return (
      <ProfileSetup
        signupDraft={signupDraft}
        accessToken={accessToken}
        onBack={() => setStep("auth")}
        onComplete={handleProfileComplete}
      />
    );
  }

  if (step !== "dashboard") {
    return (
      <AuthScreen
        onLogin={handleAuthenticatedSession}
        onNeedsOnboarding={handleNeedsOnboarding}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-900 lg:flex">
      <Sidebar
        onLogout={logoutRequest}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      <main className="min-w-0 flex-1">
        <Topbar
          user={user}
          selectedProject={selectedProject}
          onCreate={() => setModalOpen(true)}
          canCreate={location.pathname === "/" && remaining > 0}
          setMobileMenuOpen={setMobileMenuOpen}
        />

        <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
          <Outlet context={outletContext} />
        </div>
      </main>

      {modalOpen ? (
        <CreateProjectModal
          remaining={remaining}
          accessToken={accessToken}
          onClose={() => setModalOpen(false)}
          onCreate={addProject}
        />
      ) : null}
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import { Wallet } from "lucide-react";
import { apiRequest } from "../lib/api";
import { clearSession, getStoredSession, normalizeAccount, SESSION_EVENT, ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "../lib/auth";
import AuthScreen from "./AuthScreen";
import ProfileSetup from "./ProfileSetup";
import Sidebar from "../components/portal/Sidebar";
import Topbar from "../components/portal/Topbar";
import CreateProjectModal from "../components/portal/CreateProjectModal";

function LoadingScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-socket-cloud px-4 text-slate-900">
      <div className="console-card p-7 text-center">
        <div className="mx-auto flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-socket-950 text-socket-mint">
          <Wallet className="h-5 w-5" />
        </div>
        <p className="mt-4 text-sm font-semibold text-slate-950">
          Loading SocketFi console…
        </p>
      </div>
    </div>
  );
}

export default function DevelopersPortalLayout() {
  const navigate = useNavigate();
  const location = useLocation();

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

  const [bootstrapError, setBootstrapError] = useState("");
  const [retryBootstrap, setRetryBootstrap] = useState(0);
  const selectedProjectId = location.pathname.match(/^\/projects\/([^/]+)/)?.[1];
  const selectedProject = projects.find(
    (project) => String(project.id) === String(selectedProjectId)
  );

  const loadProjects = useCallback(async (token) => {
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
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      setBootstrapError("");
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
        if (!active) return;
        setUser(normalizeAccount(data.account));
        const current = getStoredSession();
        setAccessToken(current.accessToken);
        setRefreshToken(current.refreshToken);
        if (data.account.onboardingComplete) setStep("dashboard");
        else { setSignupDraft({ email: data.account.email }); setStep("profile"); }
      } catch (error) {
        if (!active) return;
        if (error.status === 401) { clearSession(); setStep("auth"); }
        else setBootstrapError(error.message);
      }
    }

    bootstrap();
    return () => { active = false; };
  }, [retryBootstrap]);

  useEffect(() => {
    const synchronize = (event) => {
      if (event.type === "storage" && event.key !== null && ![ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY].includes(event.key)) return;
      const current = getStoredSession();
      setAccessToken(current.accessToken);
      setRefreshToken(current.refreshToken);
      if (!current.accessToken) {
        setUser(null); setProjects([]); setStep("auth");
      }
    };
    window.addEventListener(SESSION_EVENT, synchronize);
    window.addEventListener("storage", synchronize);
    return () => {
      window.removeEventListener(SESSION_EVENT, synchronize);
      window.removeEventListener("storage", synchronize);
    };
  }, []);

  useEffect(() => {
    if (step === "dashboard" && accessToken) {
      loadProjects(accessToken);
    }
  }, [accessToken, loadProjects, step]);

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
    setModalOpen(false);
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
    await apiRequest(`/projects/${projectId}`, { method: "DELETE", accessToken });
    setProjects(prev => prev.filter(project => project.id !== projectId));
    navigate("/");
  }

  async function logoutRequest() {
    try {
      const current = getStoredSession();
      if (current.refreshToken) {
        await apiRequest("/auth/logout", {
          method: "POST",
          body: { refreshToken: current.refreshToken },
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

  const outletContext = {
      user,
      accessToken,
      refreshToken,
      projects,
      loading,
      error,
      updateUser: setUser,
      selectedProject,
      openCreateProject: () => setModalOpen(true),
      updateProject,
      archiveProject,
      regenerateSecret,
      regenerateKeys,
      reloadProjects: () => loadProjects(accessToken),
    };

  if (step === "loading" && bootstrapError) return <div className="mx-auto max-w-md px-5 py-20"><h1 className="mb-5 text-2xl font-semibold">Unable to load your workspace</h1><Alert>{bootstrapError}</Alert><div className="mt-5 flex gap-3"><Button onClick={() => setRetryBootstrap(n => n + 1)}>Try again</Button><Button variant="secondary" onClick={() => { clearSession(); setStep("auth"); }}>Sign out</Button></div></div>;
  if (step === "loading") return <LoadingScreen />;

  if (step === "profile") {
    return (
      <ProfileSetup
        signupDraft={signupDraft}
        accessToken={accessToken}
        onBack={() => { clearSession(); setStep("auth"); }}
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
    <div style={{ minHeight: "calc(100dvh - var(--console-banner-height, 0px))" }} className="bg-socket-cloud text-slate-900 lg:flex">
      <a href="#console-main" className="sr-only fixed left-4 top-4 z-[80] rounded-lg bg-white px-4 py-3 text-sm font-semibold shadow focus:not-sr-only">Skip to content</a>
      <Sidebar
        onLogout={logoutRequest}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      <main id="console-main" tabIndex={-1} className="min-w-0 flex-1">
        <Topbar
          user={user}
          selectedProject={selectedProject}
          onCreate={() => setModalOpen(true)}
          canCreate={false}
          setMobileMenuOpen={setMobileMenuOpen}
        />

        <div className="mx-auto max-w-[1480px] px-4 py-8 sm:px-6 lg:px-8 lg:py-8">
          <Outlet context={outletContext} />
        </div>
      </main>

      {modalOpen ? (
        <CreateProjectModal
          accessToken={accessToken}
          onClose={() => setModalOpen(false)}
          onCreate={addProject}
          onCheckProjects={() => { setModalOpen(false); loadProjects(accessToken); navigate("/"); }}
        />
      ) : null}
    </div>
  );
}

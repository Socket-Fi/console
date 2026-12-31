import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import ScrollToTop from "./ScrollToTop";
import DevelopersPortalLayout from "./pages/DevelopersPortalLayout";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import BillingPage from "./pages/BillingPage";
import UsagePage from "./pages/UsagePage";
import DomainsPage from "./pages/TenantDomainsPage";
import EnvironmentBanner from "./components/portal/EnvironmentBanner";
import SettingsPage from "./pages/SettingsPage";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsAndConditions from "./pages/TermsAndConditions";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <Router>
      <EnvironmentBanner />
      <ScrollToTop />

      <Routes>
        <Route path="/" element={<DevelopersPortalLayout />}>
          <Route index element={<ProjectsPage />} />
          <Route path="projects/:projectId" element={<ProjectDetailPage />} />
          <Route path="usage" element={<UsagePage />} />
          <Route path="billing" element={<BillingPage />} />
          {/* <Route path="api" element={<AdvancedApiPage />} /> */}
          <Route path="domains" element={<DomainsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}

import { Settings } from "lucide-react";
import PlaceholderPage from "../components/portal/PlaceholderPage";

export default function SettingsPage() {
  return (
    <PlaceholderPage
      title="Settings"
      description="Workspace profile, team members, security settings, and organization controls can be added here."
      icon={Settings}
    />
  );
}

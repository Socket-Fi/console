import { BarChart3 } from "lucide-react";
import PlaceholderPage from "../components/portal/PlaceholderPage";

export default function UsagePage() {
  return (
    <PlaceholderPage
      title="Usage"
      description="Track authentication attempts, transaction requests, active projects, and SDK usage once analytics events are connected."
      icon={BarChart3}
    />
  );
}

import { useState } from "react";
import { ChatWorkspace } from "./features/chat/ChatWorkspace";
import { LeftRail } from "./features/leftRail/LeftRail";
import { ReportDrawer } from "./features/reportDrawer/ReportDrawer";
import "./styles.css";

export default function App() {
  const [isReportOpen, setReportOpen] = useState(false);

  return (
    <div className="app-shell">
      <LeftRail />
      <ChatWorkspace onOpenReport={() => setReportOpen(true)} />
      <ReportDrawer isOpen={isReportOpen} onClose={() => setReportOpen(false)} />
    </div>
  );
}

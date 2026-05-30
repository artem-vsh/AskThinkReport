import { useState } from "react";
import { Tabs, type TabItem } from "../../shared/ui/Tabs";
import { ChatsTab } from "./chatsTab/ChatsTab";
import { ExcelsTab } from "./excelsTab/ExcelsTab";
import "./leftRail.css";

type RailTab = "chats" | "excels";

export function LeftRail() {
  const [activeTab, setActiveTab] = useState<RailTab>("chats");
  const tabs: TabItem<RailTab>[] = [
    { id: "chats", label: "Chats", content: <ChatsTab /> },
    { id: "excels", label: "Excels", content: <ExcelsTab /> }
  ];

  return (
    <aside className="left-rail">
      <header className="left-rail__header">
        <div className="left-rail__brand">Ask Think Report</div>
        <div className="left-rail__subtitle">Local workbook reporting</div>
      </header>
      <div className="left-rail__body">
        <Tabs activeTab={activeTab} onChange={setActiveTab} tabs={tabs} />
      </div>
    </aside>
  );
}

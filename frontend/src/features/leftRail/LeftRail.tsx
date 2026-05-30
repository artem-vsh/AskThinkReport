import { useState, type DragEvent } from "react";
import { Tabs, type TabItem } from "../../shared/ui/Tabs";
import { ChatsTab } from "./chatsTab/ChatsTab";
import { ExcelsTab } from "./excelsTab/ExcelsTab";
import "./leftRail.css";

type RailTab = "chats" | "excels";

type LeftRailProps = {
  onFilesDropped?: (files: File[]) => void;
};

export function LeftRail({ onFilesDropped }: LeftRailProps) {
  const [activeTab, setActiveTab] = useState<RailTab>("chats");
  const [isDragOver, setDragOver] = useState(false);
  const tabs: TabItem<RailTab>[] = [
    { id: "chats", label: "Chats", content: <ChatsTab /> },
    { id: "excels", label: "Excels", content: <ExcelsTab /> }
  ];

  function handleDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragOver(true);
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragOver(false);
    onFilesDropped?.(Array.from(event.dataTransfer.files));
  }

  return (
    <aside
      aria-busy={isDragOver}
      aria-label="Workbook navigation and upload drop target"
      className={`left-rail ${isDragOver ? "left-rail--drag-over" : ""}`}
      onDragLeave={() => setDragOver(false)}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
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

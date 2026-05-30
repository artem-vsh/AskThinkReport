import { useState, type DragEvent } from "react";
import { Settings } from "lucide-react";
import { Tabs, type TabItem } from "../../shared/ui/Tabs";
import { ChatsTab } from "./chatsTab/ChatsTab";
import { ExcelsTab } from "./excelsTab/ExcelsTab";
import "./leftRail.css";
import type { ChatSummary, WorkbookFile } from "../../shared/api/types";

type RailTab = "chats" | "excels";

type LeftRailProps = {
  chats?: ChatSummary[];
  onCreateChat?: () => void;
  onFilesDropped?: (files: File[]) => void;
  onFilesSelected?: (files: File[]) => void;
  onOpenSettings?: () => void;
  onSelectChat?: (chatId: string) => void;
  selectedChatId?: string | null;
  workbooks?: WorkbookFile[];
};

export function LeftRail({
  chats,
  onCreateChat,
  onFilesDropped,
  onFilesSelected,
  onOpenSettings,
  onSelectChat,
  selectedChatId,
  workbooks
}: LeftRailProps) {
  const [activeTab, setActiveTab] = useState<RailTab>("chats");
  const [isDragOver, setDragOver] = useState(false);
  const tabs: TabItem<RailTab>[] = [
    {
      id: "chats",
      label: "Chats",
      content: (
        <ChatsTab
          chats={chats}
          onCreateChat={onCreateChat}
          onSelectChat={onSelectChat}
          selectedChatId={selectedChatId}
        />
      )
    },
    { id: "excels", label: "Sources", content: <ExcelsTab onFilesSelected={onFilesSelected} workbooks={workbooks} /> }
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
        <div className="left-rail__topline">
          <div className="left-rail__brand">Ask Think Report</div>
          <button
            aria-label="Open settings"
            className="icon-button"
            onClick={onOpenSettings}
            title="Open settings"
            type="button"
          >
            <Settings aria-hidden="true" size={17} />
          </button>
        </div>
        <div className="left-rail__subtitle">Local workbook reporting</div>
      </header>
      <div className="left-rail__body">
        <Tabs activeTab={activeTab} onChange={setActiveTab} tabs={tabs} />
      </div>
    </aside>
  );
}

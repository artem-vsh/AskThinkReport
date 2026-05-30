import type { ReactNode } from "react";

export type TabItem<T extends string> = {
  id: T;
  label: string;
  content: ReactNode;
};

type TabsProps<T extends string> = {
  tabs: TabItem<T>[];
  activeTab: T;
  onChange: (tab: T) => void;
};

export function Tabs<T extends string>({ tabs, activeTab, onChange }: TabsProps<T>) {
  return (
    <div>
      <div className="tabs" role="tablist">
        {tabs.map((tab) => (
          <button
            aria-selected={activeTab === tab.id}
            className="tab-button"
            key={tab.id}
            onClick={() => onChange(tab.id)}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <section hidden={activeTab !== tab.id} key={tab.id} role="tabpanel">
          {tab.content}
        </section>
      ))}
    </div>
  );
}

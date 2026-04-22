import React, { useState } from 'react';
import Button from './Button';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
  content: React.ReactNode;
}

export interface TabsProps {
  tabs: TabItem[];
  defaultValue?: string;
  onChange?: (id: string) => void;
  className?: string;
}

const Tabs: React.FC<TabsProps> = ({ tabs, defaultValue, onChange, className = '' }) => {
  const [activeTab, setActiveTab] = useState(defaultValue || (tabs.length > 0 ? tabs[0].id : null));

  const handleTabChange = (id: string) => {
    setActiveTab(id);
    if (onChange) onChange(id);
  };

  return (
    <div className={`w-full ${className}`}>
      <div className="flex space-x-1 rounded-[14px] bg-[var(--surface-hover)] p-1.5 border border-[var(--border)] overflow-x-auto custom-scrollbar">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <Button
              key={tab.id}
              variant="ghost"
              onClick={() => handleTabChange(tab.id)}
              className={`!flex-1 !min-w-[120px] !flex !items-center !justify-center !gap-2 !rounded-[10px] !px-4 !py-2.5 !text-xs !font-bold !uppercase !tracking-wider !transition-all !duration-300 !ease-in-out !whitespace-nowrap !h-auto ${
                isActive 
                  ? '!bg-[var(--elevated)] !text-[var(--text-primary)] !shadow-[var(--shadow-sm)]' 
                  : '!text-[var(--text-muted)] hover:!text-[var(--text-primary)] hover:!bg-[var(--background)] hover:!scale-[1.02]'
              }`}
            >
              {tab.icon && <span className={isActive ? 'text-[var(--primary)]' : 'opacity-70'}>{tab.icon}</span>}
              {tab.label}
              {tab.badge && (
                <span className={`ml-1.5 inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[9px] font-black ${isActive ? 'bg-[var(--primary)] text-white' : 'bg-[var(--border)] text-[var(--text-secondary)]'}`}>
                  {tab.badge}
                </span>
              )}
            </Button>
          );
        })}
      </div>
      <div className="mt-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
        {tabs.find(t => t.id === activeTab)?.content}
      </div>
    </div>
  );
};

export default Tabs;

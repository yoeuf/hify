import React from "react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-32 animate-in fade-in duration-500">
      <Icon size={36} strokeWidth={1.2} className="text-black/10 mb-1" />
      <span className="text-[11px] font-black uppercase tracking-[0.18em] text-black/25">{title}</span>
      {description && (
        <span className="text-[11px] text-black/20 max-w-[300px] text-center leading-relaxed">{description}</span>
      )}
      {action && (
        <button
          onClick={action.onClick}
          className="mt-2 px-6 h-8 rounded-full border border-black/8 bg-black/[0.03] hover:bg-black/[0.06] text-[10px] font-black uppercase tracking-[0.15em] text-black/25 hover:text-black/50 transition-all"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

import React from "react";
import { type TreeNode } from "../../hooks/useSidebar";
import { T, sans } from "../../lib/tokens";

const glass: React.CSSProperties = {
  background: "rgba(255,255,255,0.55)",
  backdropFilter: "blur(28px) saturate(180%)",
  WebkitBackdropFilter: "blur(28px) saturate(180%)",
  border: "1px solid rgba(255,255,255,0.45)",
};

export function Dropdown({
  items, activePath, onNavigate, onEnter, onLeave,
}: {
  items: TreeNode[];
  activePath: string;
  onNavigate: (path: string) => void;
  onEnter: () => void;
  onLeave: () => void;
}) {
  return (
    <div
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      style={{
        position: "absolute",
        top: "calc(100% + 10px)",
        left: "50%",
        transform: "translateX(-50%)",
        minWidth: 160,
        ...glass,
        borderRadius: 14,
        boxShadow: "0 16px 48px rgba(0,0,0,0.12), 0 4px 16px rgba(0,0,0,0.06)",
        padding: 6,
        zIndex: 200,
        display: "flex",
        flexDirection: "column",
        gap: 2,
      }}
    >
      {items.map((item) => {
        const isActive = item.path
          ? activePath === item.path || activePath.startsWith(item.path + "/")
          : false;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => item.path && onNavigate(item.path)}
            style={{
              display: "flex",
              alignItems: "center",
              width: "100%",
              padding: "8px 12px",
              borderRadius: 10,
              border: "none",
              cursor: "pointer",
              background: isActive
                ? "linear-gradient(135deg, rgba(228,36,28,0.18), rgba(228,36,28,0.08))"
                : "transparent",
              color: isActive ? T.primary : T.ink,
              fontFamily: sans,
              fontSize: 13,
              fontWeight: isActive ? 700 : 500,
              textAlign: "left",
              transition: "all 200ms",
              whiteSpace: "nowrap",
            }}
            onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = "rgba(0,0,0,0.05)"; }}
            onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = "transparent"; }}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

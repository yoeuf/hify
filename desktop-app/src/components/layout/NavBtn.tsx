import React, { useRef, useState } from "react";
import { type TreeNode } from "../../hooks/useSidebar";
import { T, sans } from "../../lib/tokens";

const glass: React.CSSProperties = {
  background: "rgba(255,255,255,0.55)",
  backdropFilter: "blur(28px) saturate(180%)",
  WebkitBackdropFilter: "blur(28px) saturate(180%)",
  border: "1px solid rgba(255,255,255,0.45)",
};

export function NavBtn({
  tab, activePath, onNavigate, onContextMenu,
}: {
  tab: TreeNode;
  activePath: string;
  onNavigate: (path: string) => void;
  onContextMenu?: (tab: TreeNode, x: number, y: number) => void;
}) {
  const hasChildren = !!(tab.children && tab.children.length > 0);
  const isActive = tab.path
    ? tab.path === "/dashboard"
      ? activePath === "/dashboard" || activePath === "/"
      : activePath === tab.path || activePath.startsWith(tab.path + "/")
    : false;
  const Icon = tab.icon!;

  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleClose = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 120);
  };
  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };

  return (
    <div
      className="hify-nav-btn-wrap"
      style={{ position: "relative", flexShrink: 0 }}
      onMouseEnter={() => { cancelClose(); if (hasChildren) setOpen(true); }}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        onClick={() => tab.path && onNavigate(tab.path)}
        onContextMenu={(e) => { if (!onContextMenu) return; e.preventDefault(); onContextMenu(tab, e.clientX, e.clientY); }}
        style={{
          position: "relative",
          width: 40,
          height: 40,
          borderRadius: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          border: isActive ? "1px solid rgba(227, 18, 30, 0.4)" : "1px solid transparent",
          background: isActive ? "linear-gradient(135deg, var(--primary), var(--primary-dark))" : "transparent",
          boxShadow: isActive ? "0 8px 24px var(--primary-glow)" : "none",
          transform: isActive ? "scale(1.08)" : "scale(1)",
          transition: "all 250ms cubic-bezier(0.23, 1, 0.32, 1)",
          color: isActive ? "#fff" : T.muted,
          flexShrink: 0,
        }}
        onMouseEnter={(e) => { if (!isActive) { e.currentTarget.style.color = T.ink; e.currentTarget.style.background = "rgba(0,0,0,0.05)"; } }}
        onMouseLeave={(e) => { if (!isActive) { e.currentTarget.style.color = T.muted; e.currentTarget.style.background = "transparent"; } }}
      >
        <Icon size={18} strokeWidth={isActive ? 2.5 : 1.8} />
        {isActive && (
          <span style={{
            position: "absolute", bottom: -6, left: "50%", transform: "translateX(-50%)",
            width: 4, height: 4, borderRadius: "50%",
            background: T.primary, boxShadow: "0 0 12px var(--primary-glow)",
          }} />
        )}
      </button>

      {/* Tooltip for leaf nodes */}
      {!hasChildren && (
        <span className="hify-nav-tooltip" style={{
          position: "absolute", top: "calc(100% + 10px)", left: "50%",
          transform: "translateX(-50%)", padding: "4px 10px", borderRadius: 8,
          ...glass, boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
          color: T.ink, fontFamily: sans, fontSize: 10, fontWeight: 700,
          whiteSpace: "nowrap", pointerEvents: "none", zIndex: 200, opacity: 0,
          transition: "opacity 150ms",
        }}>
          {tab.label}
        </span>
      )}

      {/* Dropdown for nodes with children */}
      {hasChildren && open && (
        <div
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
          style={{
            position: "absolute",
            top: "calc(100% + 10px)",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 300,
            ...glass,
            borderRadius: 14,
            boxShadow: "0 16px 48px rgba(0,0,0,0.13), 0 2px 8px rgba(0,0,0,0.06)",
            padding: 6,
            minWidth: 180,
            animation: "fnav-drop 180ms cubic-bezier(0.34,1.56,0.64,1)",
          }}
        >
          <style>{`
            @keyframes fnav-drop {
              from { opacity: 0; transform: translateX(-50%) translateY(-6px) scale(0.97); }
              to   { opacity: 1; transform: translateX(-50%) translateY(0)     scale(1);    }
            }
          `}</style>

          {/* Section label */}
          <div style={{
            padding: "4px 10px 6px",
            fontFamily: sans,
            fontSize: 9,
            fontWeight: 800,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: T.muted,
          }}>
            {tab.label}
          </div>

          {tab.children!.map((child) => {
            const ChildIcon = child.icon;
            const childActive = child.path
              ? activePath === child.path || activePath.startsWith(child.path + "/")
              : false;

            return (
              <button
                key={child.id}
                type="button"
                onClick={() => { child.path && onNavigate(child.path); setOpen(false); }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 9,
                  border: "none",
                  cursor: "pointer",
                  fontFamily: sans,
                  fontSize: 13,
                  fontWeight: childActive ? 700 : 500,
                  textAlign: "left",
                  background: childActive ? "rgba(228,36,28,0.08)" : "transparent",
                  color: childActive ? T.primary : T.ink,
                  transition: "background 140ms",
                }}
                onMouseEnter={(e) => { if (!childActive) e.currentTarget.style.background = "rgba(0,0,0,0.04)"; }}
                onMouseLeave={(e) => { if (!childActive) e.currentTarget.style.background = "transparent"; }}
              >
                {ChildIcon && (
                  <span style={{ color: childActive ? T.primary : T.muted, flexShrink: 0 }}>
                    <ChildIcon size={15} strokeWidth={childActive ? 2.5 : 1.8} />
                  </span>
                )}
                <span style={{ flex: 1 }}>{child.label}</span>
                {child.badge && (
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: "1px 6px",
                    borderRadius: 6, background: "rgba(228,36,28,0.1)", color: T.primary,
                  }}>
                    {child.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

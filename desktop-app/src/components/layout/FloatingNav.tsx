import { useState, useEffect, useRef } from "react";
import { LogOut } from "lucide-react";
import { type TreeNode } from "../../hooks/useSidebar";
import { T } from "../../lib/tokens";
import { NavBtn } from "./NavBtn";
import { useAuthStore } from "../../store/auth";
import logoSrc from "../../../../packages/imgs/logo.png";
import "./Layout.css";

const TRIGGER_PX = 64;

function Sep() {
  return <div style={{ width: 1, height: 20, background: T.border, margin: "0 2px", flexShrink: 0 }} />;
}

export function FloatingNav({
  homeTab, groupMain, groupTools, settingsTab, activePath, onNavigate, onContextMenu,
}: {
  homeTab: TreeNode;
  groupMain: TreeNode[];
  groupTools: TreeNode[];
  settingsTab: TreeNode;
  activePath: string;
  onNavigate: (path: string) => void;
  onContextMenu: (tab: TreeNode, x: number, y: number) => void;
}) {
  const [visible, setVisible] = useState(true);
  const [isLocked, setIsLocked] = useState(true);
  const hideTimer = useRef<any>(null);
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    if (isLocked) { setVisible(true); return; }
    const onMove = (e: MouseEvent) => {
      if (e.clientY <= TRIGGER_PX) {
        clearTimeout(hideTimer.current);
        setVisible(true);
      } else {
        clearTimeout(hideTimer.current);
        hideTimer.current = setTimeout(() => setVisible(false), 600);
      }
    };
    window.addEventListener("mousemove", onMove);
    return () => { window.removeEventListener("mousemove", onMove); clearTimeout(hideTimer.current); };
  }, [isLocked]);

  const onNavEnter = () => { clearTimeout(hideTimer.current); setVisible(true); };
  const onNavLeave = () => {
    if (isLocked) return;
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setVisible(false), 600);
  };

  return (
    <div
      onMouseEnter={onNavEnter}
      onMouseLeave={onNavLeave}
      className="hify-glass"
      style={{
        position: "fixed",
        top: 20,
        left: 20,
        transform: visible ? "translateY(0)" : "translateY(calc(-100% - 28px))",
        transition: visible
          ? "transform 0.42s cubic-bezier(0.34, 1.56, 0.64, 1)"
          : "transform 0.35s cubic-bezier(0.4, 0, 0.2, 1)",
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        gap: 4,
        padding: "8px 10px",
        borderRadius: 20,
        boxShadow: "0 20px 60px rgba(0,0,0,0.12), 0 4px 16px rgba(0,0,0,0.06)",
      }}
    >
      {/* Logo / Lock */}
      <button
        type="button"
        onClick={() => setIsLocked((l) => !l)}
        title={isLocked ? "Unpin navigation" : "Pin navigation"}
        style={{
          width: 36, height: 36, borderRadius: 10, display: "flex",
          alignItems: "center", justifyContent: "center", cursor: "pointer",
          border: "none", flexShrink: 0, marginRight: 2,
          background: isLocked ? "linear-gradient(135deg, #E4241C, #A51A14)" : "rgba(0,0,0,0.05)",
          boxShadow: isLocked ? "0 0 12px rgba(228,36,28,0.35)" : "none",
          transition: "all 300ms",
        }}
      >
        <img
          src={logoSrc}
          alt="Air Algérie"
          style={{
            height: 22, width: "auto", objectFit: "contain",
            filter: isLocked ? "brightness(0) invert(1)" : "none",
            transition: "filter 300ms",
          }}
        />
      </button>

      <Sep />

      <NavBtn tab={homeTab} activePath={activePath} onNavigate={onNavigate} />

      <Sep />

      {groupMain.map((tab) => (
        <NavBtn
          key={tab.id}
          tab={tab}
          activePath={activePath}
          onNavigate={onNavigate}
          onContextMenu={tab.id === "departments" ? onContextMenu : undefined}
        />
      ))}

      <Sep />

      {groupTools.map((tab) => (
        <NavBtn key={tab.id} tab={tab} activePath={activePath} onNavigate={onNavigate} />
      ))}

      <Sep />

      <NavBtn tab={settingsTab} activePath={activePath} onNavigate={onNavigate} />

      <Sep />

      {/* Logout */}
      <button
        type="button"
        onClick={() => logout()}
        title="Sign out"
        style={{
          width: 36, height: 36, display: "flex", alignItems: "center",
          justifyContent: "center", borderRadius: 10, border: "none",
          cursor: "pointer", background: "transparent", color: T.muted,
          transition: "all 140ms", flexShrink: 0,
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(239,68,68,0.1)"; e.currentTarget.style.color = "#ef4444"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = T.muted; }}
      >
        <LogOut size={15} />
      </button>
    </div>
  );
}

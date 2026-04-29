import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { type TreeNode } from "../../hooks/useSidebar";
import { T } from "../../lib/tokens";
import { NavBtn } from "./NavBtn";
import logoSrc from "../../../../packages/imgs/logo.png";

const TRIGGER_PX = 64;

function Sep() {
  return <div style={{ width: 1, height: 24, background: "var(--nav-sep)", margin: "0 4px", flexShrink: 0 }} />;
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
    <motion.div
      onMouseEnter={onNavEnter}
      onMouseLeave={onNavLeave}
      className="hify-glass"
      initial={false}
      animate={{
        y: visible ? 0 : -100,
        opacity: visible ? 1 : 0,
      }}
      transition={{
        type: "spring",
        stiffness: 260,
        damping: 30,
      }}
      style={{
        position: "fixed",
        top: 20,
        left: "50%",
        x: "-50%",
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 8px",
        borderRadius: 20,
        background: "var(--glass-bg)",
        backdropFilter: "blur(24px) saturate(180%)",
        WebkitBackdropFilter: "blur(24px) saturate(180%)",
        border: "1px solid var(--glass-border)",
        boxShadow: "0 20px 60px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.03)",
      }}
    >
      {/* Logo / Lock */}
      <motion.button
        type="button"
        onClick={() => setIsLocked((l) => !l)}
        title={isLocked ? "Unpin navigation" : "Pin navigation"}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        style={{
          width: 40, height: 40, borderRadius: 12, display: "flex",
          alignItems: "center", justifyContent: "center", cursor: "pointer",
          border: "1px solid transparent", flexShrink: 0,
          background: isLocked ? "var(--primary)" : "rgba(255, 255, 255, 0.05)",
          boxShadow: isLocked ? "0 4px 15px var(--primary-glow)" : "none",
          transition: "background-color 0.3s, box-shadow 0.3s",
          outline: "none",
        }}
      >
        <img
          src={logoSrc}
          alt="Air Algérie"
          style={{
            height: 22, width: "auto", objectFit: "contain",
            filter: "brightness(0) invert(1)",
            opacity: isLocked ? 1 : 0.7,
            transition: "opacity 300ms",
          }}
        />
      </motion.button>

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
    </motion.div>
  );
}

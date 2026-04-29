import { motion, AnimatePresence } from "framer-motion";
import { type TreeNode } from "../../hooks/useSidebar";
import { T, sans } from "../../lib/tokens";

const glass: React.CSSProperties = {
  background: "rgba(15, 23, 42, 0.9)",
  backdropFilter: "blur(12px) saturate(180%)",
  WebkitBackdropFilter: "blur(12px) saturate(180%)",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.2)",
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

  return (
    <div
      className="hify-nav-btn-wrap"
      style={{ position: "relative", flexShrink: 0 }}
    >
      <motion.button
        type="button"
        onClick={() => tab.path && onNavigate(tab.path)}
        onContextMenu={(e) => { if (!onContextMenu) return; e.preventDefault(); onContextMenu(tab, e.clientX, e.clientY); }}
        whileHover={{ scale: 1.05, y: -1 }}
        whileTap={{ scale: 0.95 }}
        style={{
          position: "relative",
          width: 44,
          height: 44,
          borderRadius: 14,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          border: "1px solid transparent",
          background: "transparent",
          transition: "all 0.3s cubic-bezier(0.23, 1, 0.32, 1)",
          color: T.muted,
          flexShrink: 0,
          outline: "none",
        }}
        animate={{
          backgroundColor: isActive ? "var(--primary)" : "transparent",
          borderColor: isActive ? "rgba(255, 255, 255, 0.1)" : "transparent",
          boxShadow: isActive ? "0 10px 20px var(--primary-glow)" : "none",
          color: isActive ? "#fff" : "var(--nav-text-muted)",
        }}
      >
        <Icon size={20} strokeWidth={isActive ? 2.2 : 1.5} />
        
        {isActive && (
          <motion.div
            layoutId="nav-active-pill"
            style={{
              position: "absolute",
              bottom: -8,
              left: "50%",
              transform: "translateX(-50%)",
              width: 14,
              height: 3,
              borderRadius: 2,
              background: "var(--primary)",
              boxShadow: "0 0 10px var(--primary-glow)",
            }}
          />
        )}
      </motion.button>

      {/* Tooltip */}
      <AnimatePresence>
        {!hasChildren && (
          <motion.span 
            className="hify-nav-tooltip" 
            initial={{ opacity: 0, y: 10, x: "-50%", scale: 0.95 }}
            whileHover={{ opacity: 1, y: 0, x: "-50%", scale: 1 }}
            style={{
              position: "absolute", 
              top: "calc(100% + 14px)", 
              left: "50%",
              padding: "6px 12px", 
              borderRadius: 8,
              ...glass,
              color: "#fff", 
              fontFamily: sans, 
              fontSize: 11, 
              fontWeight: 600,
              whiteSpace: "nowrap", 
              pointerEvents: "none", 
              zIndex: 200,
            }}
          >
            {tab.label}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import {
  LayoutDashboard,
  Wallet,
  Building2,
  Users,
  Activity,
  CheckSquare,
  Settings,
  Plus,
  FileSpreadsheet,
  FileText,
  Globe,
  Power,
  Loader2,
  ExternalLink,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { type TreeNode } from "../hooks/useSidebar";
import { T, mono, sans } from "../lib/tokens";
import { useCustomDepartments } from "../lib/departments";
import AddDepartmentDialog from "./AddDepartmentDialog";
import { useAuthStore } from "../store/auth";
import logoSrc from "../../../packages/imgs/logo.png";

/* ── Constants ───────────────────────────────────────────────────────── */
const ADMIN_API = "http://localhost:3001";
const WEB_APP_URL = "http://localhost:5173";
const POLL_FAST_MS = 1500;
const POLL_SLOW_MS = 5000;
const TRIGGER_PX = 64;

/* ── Nav data ────────────────────────────────────────────────────────── */
const HOME: TreeNode = {
  id: "dashboard",
  label: "Dashboard",
  icon: LayoutDashboard,
  path: "/dashboard",
};

const BASE_GROUP_MAIN: TreeNode[] = [
  { id: "budget",      label: "Budget",      icon: Wallet,          path: "/budget"      },
  { id: "departments", label: "Departments", icon: Building2,       path: "/departments", children: [] },
  { id: "employees",   label: "Employees",   icon: Users,           path: "/employees"   },
  { id: "import",      label: "Import",      icon: FileSpreadsheet, path: "/import"      },
  { id: "reports",     label: "Reports",     icon: FileText,        path: "/reports"     },
];

const GROUP_TOOLS: TreeNode[] = [
  {
    id: "ate",
    label: "ATE",
    icon: Activity,
    path: "/ate",
    children: [
      { id: "ate/budget",    label: "Budget",    path: "/ate/budget"    },
      { id: "ate/teachers",  label: "Teachers",  path: "/ate/teachers"  },
      { id: "ate/employees", label: "Employees", path: "/ate/employees" },
    ],
  },
  {
    id: "realisation",
    label: "Realisation",
    icon: CheckSquare,
    path: "/realisation",
    children: [
      { id: "realisation/month",     label: "Month",     path: "/realisation/month"     },
      { id: "realisation/trimester", label: "Trimester", path: "/realisation/trimester" },
      { id: "realisation/semester",  label: "Semester",  path: "/realisation/semester"  },
      { id: "realisation/year",      label: "Year",      path: "/realisation/year"      },
      { id: "realisation/costume",   label: "Costume",   path: "/realisation/costume"   },
    ],
  },
];

const SETTINGS_TAB: TreeNode = { id: "settings", label: "Settings", icon: Settings, path: "/settings" };

/* ── useLiveTime ─────────────────────────────────────────────────────── */
type LiveTime = { day: string; time: string };

function formatTime(d: Date): LiveTime {
  const day = new Intl.DateTimeFormat("fr-FR", { weekday: "short" }).format(d);
  const time = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(d);
  return { day: day.replace(".", ""), time };
}

function useLiveTime(): LiveTime {
  const [value, setValue] = useState(() => formatTime(new Date()));
  useEffect(() => {
    const tick = () => setValue(formatTime(new Date()));
    const now = new Date();
    const msToNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const timeoutId = setTimeout(() => {
      tick();
      intervalId = setInterval(tick, 60_000);
    }, msToNextMinute);
    return () => { clearTimeout(timeoutId); if (intervalId) clearInterval(intervalId); };
  }, []);
  return value;
}

/* ── useWebApp ───────────────────────────────────────────────────────── */
type WebAppState = "online" | "offline" | "starting" | "stopping" | "unknown";

function useWebApp() {
  const [state, setState] = useState<WebAppState>("unknown");
  const cancelled = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef<WebAppState>(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    cancelled.current = false;
    const ping = async () => {
      try {
        const res = await fetch(`${ADMIN_API}/api/webapp/status`);
        const data = await res.json();
        if (cancelled.current) return data.online as boolean;
        setState((prev) => {
          if (prev === "starting" && !data.online) return "starting";
          if (prev === "stopping" && data.online) return "stopping";
          return data.online ? "online" : "offline";
        });
        return data.online as boolean;
      } catch {
        if (!cancelled.current) setState("offline");
        return false;
      }
    };
    const schedule = (delay: number) => { timer.current = setTimeout(loop, delay); };
    const loop = async () => {
      const online = await ping();
      if (cancelled.current) return;
      const transitioning = stateRef.current === "starting" || stateRef.current === "stopping";
      schedule(transitioning || !online ? POLL_FAST_MS : POLL_SLOW_MS);
    };
    loop();
    return () => { cancelled.current = true; if (timer.current) clearTimeout(timer.current); };
  }, []);

  const start = async () => {
    setState("starting");
    try { await fetch(`${ADMIN_API}/api/webapp/start`, { method: "POST" }); }
    catch { setState("offline"); }
  };

  const stop = async () => {
    setState("stopping");
    try { await fetch(`${ADMIN_API}/api/webapp/stop`, { method: "POST" }); }
    catch { setState("online"); }
  };

  const toggle = () => {
    if (state === "starting" || state === "stopping") return;
    if (state === "online") void stop(); else void start();
  };

  const openInBrowser = async () => {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("open_url", { url: WEB_APP_URL });
    } catch {
      window.open(WEB_APP_URL, "_blank", "noopener");
    }
  };

  return { state, toggle, openInBrowser };
}

/* ── Glass ───────────────────────────────────────────────────────────── */
const glass: React.CSSProperties = {
  background: "rgba(255,255,255,0.55)",
  backdropFilter: "blur(28px) saturate(180%)",
  WebkitBackdropFilter: "blur(28px) saturate(180%)",
  border: "1px solid rgba(255,255,255,0.45)",
};

/* ── Sep ─────────────────────────────────────────────────────────────── */
function Sep() {
  return <div style={{ width: 1, height: 20, background: T.border, margin: "0 2px", flexShrink: 0 }} />;
}

/* ── Dropdown ────────────────────────────────────────────────────────── */
function Dropdown({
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

/* ── NavBtn ──────────────────────────────────────────────────────────── */
function NavBtn({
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

  const [dropOpen, setDropOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();

  const openDrop = () => { clearTimeout(closeTimer.current); if (hasChildren) setDropOpen(true); };
  const closeDrop = () => { closeTimer.current = setTimeout(() => setDropOpen(false), 180); };

  return (
    <div
      className="hify-nav-btn-wrap"
      style={{ position: "relative", flexShrink: 0 }}
      onMouseEnter={openDrop}
      onMouseLeave={closeDrop}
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
          border: isActive ? "1px solid rgba(228,36,28,0.3)" : "1px solid transparent",
          background: isActive ? "linear-gradient(135deg, #E4241C, #A51A14)" : "transparent",
          boxShadow: isActive ? "0 4px 12px rgba(228,36,28,0.25)" : "none",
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
            background: T.primary, boxShadow: "0 0 8px rgba(228,36,28,0.7)",
          }} />
        )}
      </button>

      {/* CSS-driven tooltip for leaf nodes */}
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
      {hasChildren && dropOpen && tab.children && (
        <Dropdown
          items={tab.children}
          activePath={activePath}
          onNavigate={onNavigate}
          onEnter={() => clearTimeout(closeTimer.current)}
          onLeave={closeDrop}
        />
      )}
    </div>
  );
}

/* ── StatusPill (top-left, always visible) ───────────────────────────── */
function StatusPill() {
  const { day, time } = useLiveTime();
  const { state: webState, toggle: webToggle, openInBrowser } = useWebApp();

  const isOn = webState === "online";
  const isBusy = webState === "starting" || webState === "stopping";
  const dotColor = isOn ? "#22c55e" : isBusy ? T.primary : "#b8b3a4";
  const webLabel =
    webState === "online"   ? "Online"    :
    webState === "starting" ? "Starting…" :
    webState === "stopping" ? "Stopping…" :
    webState === "offline"  ? "Offline"   : "…";

  return (
    <div
      style={{
        position: "fixed",
        top: 20,
        right: 20,
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        gap: 4,
        padding: "8px 10px",
        borderRadius: 20,
        boxShadow: "0 20px 60px rgba(0,0,0,0.12), 0 4px 16px rgba(0,0,0,0.06)",
        ...glass,
      }}
    >
      {/* Time */}
      <div
        style={{
          display: "flex", flexDirection: "column", alignItems: "flex-end",
          lineHeight: 1, padding: "0 8px", userSelect: "none", flexShrink: 0,
        }}
      >
        <span
          style={{
            fontFamily: mono, fontSize: 8, fontWeight: 700, color: T.primary,
            textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: 2,
          }}
        >
          {day}
        </span>
        <span
          style={{
            fontFamily: mono, fontSize: 13, fontWeight: 700,
            color: T.ink, fontVariantNumeric: "tabular-nums",
          }}
        >
          {time}
        </span>
      </div>

      <Sep />

      {/* Web App Toggle */}
      <button
        type="button"
        onClick={webToggle}
        disabled={isBusy}
        title={isOn ? "Stop web app" : isBusy ? "Working…" : "Start web app (localhost:5173)"}
        style={{
          display: "flex", alignItems: "center", gap: 6, padding: "6px 10px",
          borderRadius: 10, border: "none", cursor: isBusy ? "wait" : "pointer",
          background: "transparent", transition: "background 140ms", flexShrink: 0,
        }}
        onMouseEnter={(e) => { if (!isBusy) e.currentTarget.style.background = "rgba(0,0,0,0.05)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        <span
          style={{
            width: 24, height: 24, borderRadius: 7, display: "flex",
            alignItems: "center", justifyContent: "center", flexShrink: 0,
            background: isOn ? "rgba(34,197,94,0.12)" : isBusy ? "rgba(228,36,28,0.08)" : "rgba(0,0,0,0.05)",
            color: isOn ? "#22c55e" : isBusy ? T.primary : T.muted,
          }}
        >
          {isBusy
            ? <Loader2 size={12} style={{ animation: "hify-spin 0.7s linear infinite" }} />
            : isOn ? <Globe size={12} /> : <Power size={12} />
          }
        </span>
        <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.1, alignItems: "flex-start", gap: 1 }}>
          <span
            style={{
              fontFamily: mono, fontSize: 8, fontWeight: 700, letterSpacing: "0.16em",
              textTransform: "uppercase", color: dotColor, display: "flex", alignItems: "center", gap: 4,
            }}
          >
            <span
              style={{
                width: 5, height: 5, borderRadius: "50%", background: dotColor, flexShrink: 0,
                animation: isBusy ? "hify-pulse 1s ease infinite" : "none",
              }}
            />
            {webLabel}
          </span>
          <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: T.ink2, fontVariantNumeric: "tabular-nums" }}>
            :5173
          </span>
        </span>
      </button>

      {isOn && (
        <button
          type="button"
          onClick={openInBrowser}
          title="Open in browser"
          style={{
            width: 32, height: 32, display: "flex", alignItems: "center",
            justifyContent: "center", borderRadius: 8, border: "none",
            cursor: "pointer", background: "transparent", color: T.muted,
            transition: "all 140ms", flexShrink: 0,
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(0,0,0,0.05)"; e.currentTarget.style.color = T.ink; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = T.muted; }}
        >
          <ExternalLink size={12} />
        </button>
      )}
    </div>
  );
}

/* ── FloatingNav (top-right, proximity-triggered) ────────────────────── */
function FloatingNav({
  groupMain, activePath, onNavigate, onContextMenu,
}: {
  groupMain: TreeNode[];
  activePath: string;
  onNavigate: (path: string) => void;
  onContextMenu: (tab: TreeNode, x: number, y: number) => void;
}) {
  const [visible, setVisible] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>();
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
    <>
      <style>{`
        .hify-nav-btn-wrap:hover .hify-nav-tooltip { opacity: 1 !important; }
        @keyframes hify-spin  { to { transform: rotate(360deg); } }
        @keyframes hify-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>

      <div
        onMouseEnter={onNavEnter}
        onMouseLeave={onNavLeave}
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
          ...glass,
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

        <NavBtn tab={HOME} activePath={activePath} onNavigate={onNavigate} />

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

        {GROUP_TOOLS.map((tab) => (
          <NavBtn key={tab.id} tab={tab} activePath={activePath} onNavigate={onNavigate} />
        ))}

        <Sep />

        <NavBtn tab={SETTINGS_TAB} activePath={activePath} onNavigate={onNavigate} />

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
    </>
  );
}

/* ── Layout ──────────────────────────────────────────────────────────── */
const Layout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const customDepts = useCustomDepartments();

  const [menu, setMenu] = useState<{ x: number; y: number; node: TreeNode } | null>(null);
  const [adding, setAdding] = useState(false);

  const { data: apiDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  // Build GROUP_MAIN with live department children
  const groupMain = useMemo<TreeNode[]>(() => {
    return BASE_GROUP_MAIN.map((n) => {
      if (n.id !== "departments") return n;

      const apiChildren: TreeNode[] = (apiDepts || []).map((d) => ({
        id: `departments/${d.id}`,
        label: d.name,
        path: `/departments/${d.id}`,
      }));

      const customChildren: TreeNode[] = customDepts
        .filter((cd) => !apiDepts?.some(
          (ad) => ad.name.toLowerCase().trim() === cd.name.toLowerCase().trim()
        ))
        .map((d) => ({
          id: `departments/${d.id}`,
          label: d.name,
          path: `/departments/${d.id}`,
        }));

      const allChildren = [...apiChildren, ...customChildren];
      if (allChildren.length === 0) {
        allChildren.push({ id: "departments/new", label: "Add Department…", icon: Plus, path: "/departments" });
      }
      return { ...n, children: allChildren };
    });
  }, [apiDepts, customDepts]);

  // Full tree for breadcrumb walking
  const fullNav = useMemo<TreeNode[]>(
    () => [HOME, ...groupMain, ...GROUP_TOOLS, SETTINGS_TAB],
    [groupMain]
  );

  // Close context menu on Escape / outside click
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    const onClick = () => setMenu(null);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mousedown", onClick); };
  }, [menu]);

  const breadcrumb = useMemo(() => {
    const path = location.pathname;
    const parts: string[] = [];
    const walk = (nodes: TreeNode[], trail: TreeNode[]) => {
      for (const n of nodes) {
        const next = [...trail, n];
        if (n.path && (path === n.path || (n.path !== "/" && path.startsWith(n.path + "/")))) {
          parts.push(...next.map((x) => x.label));
        }
        if (n.children) walk(n.children, next);
      }
    };
    walk(fullNav, []);
    return parts.filter((p, i) => p !== parts[i - 1]);
  }, [location.pathname, fullNav]);

  return (
    <div style={{ minHeight: "100vh", background: T.bg, position: "relative" }}>
      <StatusPill />
      <FloatingNav
        groupMain={groupMain}
        activePath={location.pathname}
        onNavigate={navigate}
        onContextMenu={(node, x, y) => {
          if (node.id !== "departments") return;
          setMenu({ node, x, y });
        }}
      />

      <main style={{
        paddingLeft: 48,
        paddingRight: 48,
        paddingTop: 96,
        paddingBottom: 80,
        minHeight: "100vh",
      }}>
        {breadcrumb.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 28 }}>
            {breadcrumb.map((label, i) => (
              <React.Fragment key={`${label}-${i}`}>
                {i > 0 && <ChevronRight size={12} style={{ color: T.muted2 }} />}
                <span style={{
                  fontFamily: i === breadcrumb.length - 1 ? sans : mono,
                  fontSize: i === breadcrumb.length - 1 ? 13 : 10,
                  fontWeight: i === breadcrumb.length - 1 ? 600 : 700,
                  textTransform: i === breadcrumb.length - 1 ? "none" : "uppercase",
                  letterSpacing: i === breadcrumb.length - 1 ? "normal" : "0.14em",
                  color: i === breadcrumb.length - 1 ? T.ink : T.muted,
                }}>
                  {label}
                </span>
              </React.Fragment>
            ))}
          </div>
        )}

        <Outlet />
      </main>

      {/* Context menu */}
      {menu && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: "fixed",
            left: Math.min(menu.x, window.innerWidth - 220),
            top: Math.min(menu.y, window.innerHeight - 80),
            minWidth: 200,
            background: T.surface,
            border: `1px solid ${T.border}`,
            borderRadius: 10,
            boxShadow: "0 12px 32px rgba(0,0,0,0.14), 0 2px 6px rgba(0,0,0,0.06)",
            padding: 4,
            zIndex: 200,
          }}
        >
          <button
            type="button"
            onClick={() => { setMenu(null); setAdding(true); }}
            style={{
              display: "flex", alignItems: "center", gap: 8, width: "100%",
              padding: "8px 10px", borderRadius: 6, border: "none", cursor: "pointer",
              background: "transparent", fontFamily: sans, fontSize: 13, color: T.ink, textAlign: "left",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = T.elevated)}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <Plus size={14} style={{ color: T.primary }} />
            Add department
          </button>
        </div>
      )}

      <AddDepartmentDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
};

export default Layout;

import React, { useEffect, useMemo, useState } from "react";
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
  ChevronRight,
  GripVertical,
  PanelLeftClose,
  PanelLeftOpen,
  Folder,
  FolderOpen,
  File,
  Plus,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { useSidebar, type TreeNode, type Bounds } from "../hooks/useSidebar";
import { T, serif, sans, mono } from "../lib/tokens";
import { useCustomDepartments } from "../lib/departments";
import AddDepartmentDialog from "./AddDepartmentDialog";
import WebAppToggle from "./WebAppToggle";

/* ── Navigation tree ─────────────────────────────────────────────────── */
const BASE_NAV: TreeNode[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/" },
  { id: "budget", label: "Budget", icon: Wallet, path: "/budget" },
  {
    id: "departments",
    label: "Departments",
    icon: Building2,
    path: "/departments",
    children: [],
  },
  { id: "employees", label: "Employees", icon: Users, path: "/employees" },
  {
    id: "ate",
    label: "ATE",
    icon: Activity,
    path: "/ate",
    children: [
      { id: "ate/budget", label: "Budget", path: "/ate/budget" },
      { id: "ate/teachers", label: "Teachers", path: "/ate/teachers" },
      { id: "ate/employees", label: "Employees", path: "/ate/employees" },
    ],
  },
  {
    id: "realisation",
    label: "Realisation",
    icon: CheckSquare,
    path: "/realisation",
    children: [
      { id: "realisation/month", label: "Month", path: "/realisation/month" },
      { id: "realisation/trimester", label: "Trimester", path: "/realisation/trimester" },
      { id: "realisation/semester", label: "Semester", path: "/realisation/semester" },
      { id: "realisation/year", label: "Year", path: "/realisation/year" },
      { id: "realisation/costume", label: "Costume", path: "/realisation/costume" },
    ],
  },
  { id: "settings", label: "Settings", icon: Settings, path: "/settings" },
  { id: "import", label: "Import", icon: FileSpreadsheet, path: "/import" },
  { id: "reports", label: "Reports", icon: FileText, path: "/reports" },
];

/* ── Tree row (showcase style) ───────────────────────────────────────── */
function NavRow({
  node,
  depth,
  selectedPath,
  expanded,
  onToggle,
  onNavigate,
  onContextMenu,
}: {
  node: TreeNode;
  depth: number;
  selectedPath: string;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  onNavigate: (path: string) => void;
  onContextMenu?: (node: TreeNode, x: number, y: number) => void;
}) {
  const hasChildren = !!node.children?.length;
  const isOpen = expanded.has(node.id);
  const isActive = node.path
    ? node.path === "/"
      ? selectedPath === "/"
      : selectedPath === node.path || selectedPath.startsWith(node.path + "/")
    : false;
  const Icon =
    node.icon ?? (hasChildren ? (isOpen ? FolderOpen : Folder) : File);

  const onClick = () => {
    if (node.path) onNavigate(node.path);
  };

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        onContextMenu={(e) => {
          if (!onContextMenu) return;
          e.preventDefault();
          onContextMenu(node, e.clientX, e.clientY);
        }}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          width: "100%",
          padding: `12px 14px 12px ${14 + depth * 18}px`,
          borderRadius: 10,
          border: "none",
          cursor: "pointer",
          background: isActive ? "oklch(0.95 0.02 35)" : "transparent",
          color: isActive ? T.primary : T.ink2,
          fontFamily: sans,
          fontSize: 13,
          fontWeight: isActive ? 600 : 500,
          textAlign: "left",
          transition: "background 140ms",
        }}
        onMouseEnter={(e) => {
          if (!isActive) e.currentTarget.style.background = T.elevated;
        }}
        onMouseLeave={(e) => {
          if (!isActive) e.currentTarget.style.background = "transparent";
        }}
      >
        <span
          onClick={(e) => {
            if (!hasChildren) return;
            e.stopPropagation();
            onToggle(node.id);
          }}
          onMouseEnter={(e) => {
            if (hasChildren) e.currentTarget.style.background = T.border;
          }}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 18,
            height: 18,
            marginLeft: -2,
            flexShrink: 0,
            borderRadius: 4,
            cursor: hasChildren ? "pointer" : "default",
            transition: "background 120ms",
          }}
        >
          <ChevronRight
            size={12}
            style={{
              opacity: hasChildren ? 1 : 0,
              transform: isOpen ? "rotate(90deg)" : "none",
              transition: "transform 160ms",
              color: T.muted,
            }}
          />
        </span>
        <Icon size={14} />
        <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {node.label}
        </span>
      </button>
      {hasChildren && isOpen && (
        <div style={{ display: "flex", flexDirection: "column", gap: 3, padding: "4px 0 10px" }}>
          {node.children!.map((child) => (
            <NavRow
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedPath={selectedPath}
              expanded={expanded}
              onToggle={onToggle}
              onNavigate={onNavigate}
              onContextMenu={onContextMenu}
            />
          ))}
        </div>
      )}
    </>
  );
}

/* ── Layout ──────────────────────────────────────────────────────────── */
const NAV_ORDER_KEY = "hify.navOrder";

const Layout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const customDepts = useCustomDepartments();

  const [menu, setMenu] = useState<{ x: number; y: number; node: TreeNode } | null>(null);
  const [adding, setAdding] = useState(false);

  // Persisted top-level order
  const [order, setOrder] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(NAV_ORDER_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(NAV_ORDER_KEY, JSON.stringify(order));
    } catch {
      /* ignore */
    }
  }, [order]);

  // Drag state for top-level reordering
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<{ id: string; after: boolean } | null>(null);

  const { data: apiDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  // Build the live nav tree (BASE_NAV + custom departments as children),
  // then apply the persisted top-level order.
  const NAV: TreeNode[] = useMemo(() => {
    const built = BASE_NAV.map((n) => {
      if (n.id !== "departments") return n;
      
      const apiChildren: TreeNode[] = (apiDepts || []).map((d) => ({
        id: `departments/${d.id}`,
        label: d.name,
        path: `/departments/${d.id}`,
      }));

      const customChildren: TreeNode[] = customDepts
        .filter(cd => !apiDepts?.some(ad => ad.name.toLowerCase().trim() === cd.name.toLowerCase().trim()))
        .map((d) => ({
          id: `departments/${d.id}`,
          label: d.name,
          path: `/departments/${d.id}`,
        }));

      return { ...n, children: [...apiChildren, ...customChildren] };
    });
    if (order.length === 0) return built;
    const byId = new Map(built.map((n) => [n.id, n]));
    const seen = new Set<string>();
    const result: TreeNode[] = [];
    for (const id of order) {
      const n = byId.get(id);
      if (n) {
        result.push(n);
        seen.add(id);
      }
    }
    for (const n of built) if (!seen.has(n.id)) result.push(n);
    return result;
  }, [customDepts, order]);

  // Close context menu on Escape or outside click
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    const onClick = () => setMenu(null);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [menu]);

  // Track viewport bounds so the floating sidebar clamps inside the window
  const [bounds, setBounds] = useState<Bounds>({
    w: typeof window !== "undefined" ? window.innerWidth : 1280,
    h: typeof window !== "undefined" ? window.innerHeight : 800,
  });
  useEffect(() => {
    const onResize = () =>
      setBounds({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const sidebar = useSidebar({
    bounds,
    initialPos: { x: 24, y: 24 },
    initialWidth: 260,
    initialExpanded: [],
    minWidth: 220,
    maxWidth: 360,
  });

  // A folder is auto-open while you are on one of its CHILD routes.
  // It collapses when you leave (or visit the parent's overview page).
  // Manual collapse via the chevron sticks until the next route change.
  useEffect(() => {
    const path = location.pathname;
    const childMatches = (n: TreeNode): boolean => {
      if (!n.children?.length) return false;
      return n.children.some((c) => {
        if (c.path && (path === c.path || path.startsWith(c.path + "/"))) return true;
        return childMatches(c);
      });
    };
    const next = new Set(sidebar.expanded);
    let changed = false;
    NAV.forEach((node) => {
      if (!node.children?.length) return;
      const should = childMatches(node);
      if (should && !next.has(node.id)) {
        next.add(node.id);
        changed = true;
      } else if (!should && next.has(node.id)) {
        next.delete(node.id);
        changed = true;
      }
    });
    if (changed) sidebar.setExpanded(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const renderWidth = sidebar.collapsed ? 56 : sidebar.width;
  const contentLeft = sidebar.pos.x + renderWidth + 24;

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
    walk(NAV, []);
    return parts.filter((p, i) => p !== parts[i - 1]);
  }, [location.pathname, NAV]);

  return (
    <div style={{ minHeight: "100vh", background: T.bg, position: "relative" }}>
      <WebAppToggle />

      {/* ── Floating sidebar (showcase style) ── */}
      <div
        style={{
          position: "fixed",
          left: sidebar.pos.x,
          top: sidebar.pos.y,
          width: renderWidth,
          background: T.surface,
          border: `1px solid ${T.border}`,
          borderRadius: 14,
          boxShadow:
            "0 10px 30px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)",
          overflow: "hidden",
          transition: "width 180ms cubic-bezier(.34,1.56,.64,1)",
          zIndex: 50,
        }}
      >
        {/* Header (drag handle) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "14px 16px",
            borderBottom: `1px solid ${T.border}`,
            userSelect: "none",
            background: T.elevated,
          }}
        >
          <GripVertical size={14} style={{ color: T.muted, opacity: 0.3 }} />
          {!sidebar.collapsed && (
            <span
              style={{
                fontFamily: mono,
                fontSize: 10,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.14em",
                color: T.muted,
                flex: 1,
              }}
            >
              Navigator
            </span>
          )}
          <button
            data-no-drag
            type="button"
            onClick={sidebar.toggleCollapsed}
            title={sidebar.collapsed ? "Expand" : "Collapse"}
            style={{
              width: 24,
              height: 24,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "transparent",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
              color: T.ink2,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = T.border)}
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "transparent")
            }
          >
            {sidebar.collapsed ? (
              <PanelLeftOpen size={14} />
            ) : (
              <PanelLeftClose size={14} />
            )}
          </button>
        </div>

        {/* Body */}
        {!sidebar.collapsed && (
          <div
            style={{
              padding: "16px 12px",
              maxHeight: "78vh",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            {NAV.map((node) => {
              const isDragging = dragId === node.id;
              const showAbove = dragOver?.id === node.id && !dragOver.after;
              const showBelow = dragOver?.id === node.id && dragOver.after;
              return (
                <div
                  key={node.id}
                  style={{
                    position: "relative",
                    opacity: isDragging ? 0.4 : 1,
                    transition: "opacity 120ms",
                  }}
                >
                  {showAbove && (
                    <div
                      style={{
                        position: "absolute",
                        left: 4,
                        right: 4,
                        top: -1,
                        height: 2,
                        background: T.primary,
                        borderRadius: 2,
                        pointerEvents: "none",
                      }}
                    />
                  )}
                  <NavRow
                    node={node}
                    depth={0}
                    selectedPath={location.pathname}
                    expanded={sidebar.expanded}
                    onToggle={sidebar.toggleFolder}
                    onNavigate={navigate}
                    onContextMenu={(n, x, y) => {
                      if (n.id !== "departments") return;
                      setMenu({ node: n, x, y });
                    }}
                  />
                  {showBelow && (
                    <div
                      style={{
                        position: "absolute",
                        left: 4,
                        right: 4,
                        bottom: -1,
                        height: 2,
                        background: T.primary,
                        borderRadius: 2,
                        pointerEvents: "none",
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Resize handle */}
        {!sidebar.collapsed && (
          <div
            onMouseDown={sidebar.startResize}
            title="Drag to resize"
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: 6,
              height: "100%",
              cursor: "col-resize",
              background: "transparent",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = T.border)
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "transparent")
            }
          />
        )}
      </div>

      {/* ── Main content well ── */}
      <main
        style={{
          paddingLeft: contentLeft,
          paddingRight: 36,
          paddingTop: 32,
          paddingBottom: 80,
          minHeight: "100vh",
          transition: "padding-left 180ms cubic-bezier(.34,1.56,.64,1)",
        }}
      >
        {/* Breadcrumb */}
        {breadcrumb.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 24,
            }}
          >
            {breadcrumb.map((label, i) => (
              <React.Fragment key={`${label}-${i}`}>
                {i > 0 && (
                  <ChevronRight size={12} style={{ color: T.muted2 }} />
                )}
                <span
                  style={{
                    fontFamily: i === breadcrumb.length - 1 ? sans : mono,
                    fontSize: i === breadcrumb.length - 1 ? 13 : 10,
                    fontWeight: i === breadcrumb.length - 1 ? 600 : 700,
                    textTransform:
                      i === breadcrumb.length - 1 ? "none" : "uppercase",
                    letterSpacing:
                      i === breadcrumb.length - 1 ? "normal" : "0.14em",
                    color: i === breadcrumb.length - 1 ? T.ink : T.muted,
                  }}
                >
                  {label}
                </span>
              </React.Fragment>
            ))}
          </div>
        )}

        <Outlet />
        {/* keep serif token referenced for tree-shake safety */}
        <span aria-hidden style={{ display: "none", fontFamily: serif }} />
      </main>

      {/* ── Context menu ── */}
      {menu && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: "fixed",
            left: Math.min(menu.x, (bounds?.w ?? window.innerWidth) - 220),
            top: Math.min(menu.y, (bounds?.h ?? window.innerHeight) - 80),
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
            onClick={() => {
              setMenu(null);
              setAdding(true);
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              width: "100%",
              padding: "8px 10px",
              borderRadius: 6,
              border: "none",
              cursor: "pointer",
              background: "transparent",
              fontFamily: sans,
              fontSize: 13,
              color: T.ink,
              textAlign: "left",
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

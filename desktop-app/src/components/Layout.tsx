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
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/", badge: "Live" },
  { id: "budget", label: "Budget", icon: Wallet, path: "/budget", description: "Financial tracking" },
  {
    id: "departments",
    label: "Departments",
    icon: Building2,
    path: "/departments",
    description: "Org structure",
    children: [],
  },
  { id: "employees", label: "Employees", icon: Users, path: "/employees", badge: "248" },
  {
    id: "ate",
    label: "ATE",
    icon: Activity,
    path: "/ate",
    description: "Training & Modules",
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
    description: "Performance stats",
    children: [
      { id: "realisation/month", label: "Month", path: "/realisation/month" },
      { id: "realisation/trimester", label: "Trimester", path: "/realisation/trimester" },
      { id: "realisation/semester", label: "Semester", path: "/realisation/semester" },
      { id: "realisation/year", label: "Year", path: "/realisation/year" },
      { id: "realisation/costume", label: "Costume", path: "/realisation/costume" },
    ],
  },
  { id: "import", label: "Import", icon: FileSpreadsheet, path: "/import", description: "Data sync" },
  { id: "reports", label: "Reports", icon: FileText, path: "/reports", description: "PDF Export" },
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

  const onClick = (e: React.MouseEvent) => {
    // If it has children and no path, or if we click the chevron area, toggle.
    // Also toggle if we are already on this path.
    if (hasChildren && (!node.path || selectedPath === node.path)) {
      onToggle(node.id);
      return;
    }
    if (node.path) onNavigate(node.path);
  };

  return (
    <>
      <div style={{ position: 'relative', marginBottom: 8 }}>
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
            gap: 16,
            width: "100%",
            padding: `12px 18px 12px ${18 + depth * 12}px`,
            borderRadius: 16,
            border: isActive ? `1px solid rgba(228, 36, 28, 0.25)` : "1px solid transparent",
            cursor: "pointer",
            background: isActive 
              ? `radial-gradient(circle at 1px 1px, rgba(228, 36, 28, 0.08) 1px, transparent 0), linear-gradient(135deg, rgba(228, 36, 28, 0.18) 0%, rgba(228, 36, 28, 0.08) 100%)`
              : "transparent",
            backgroundSize: "6px 6px, 100% 100%",
            color: isActive ? T.primary : T.ink2,
            fontFamily: sans,
            fontSize: 14,
            fontWeight: isActive ? 700 : 500,
            textAlign: "left",
            transition: "all 350ms cubic-bezier(0.23, 1, 0.32, 1)",
            position: 'relative',
            boxShadow: isActive 
              ? `0 10px 25px rgba(228, 36, 28, 0.15), inset 0 1px 1px rgba(255,255,255,0.5), inset 0 -1px 1px rgba(0,0,0,0.02)` 
              : "none",
            transform: isActive ? "scale(1.02) translateX(2px)" : "scale(1) translateX(0)",
          }}
          onMouseEnter={(e) => {
            if (!isActive) {
              e.currentTarget.style.background = "rgba(0,0,0,0.04)";
              e.currentTarget.style.transform = "translateX(4px)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.05)";
            }
          }}
          onMouseLeave={(e) => {
            if (!isActive) {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.transform = "translateX(0)";
              e.currentTarget.style.boxShadow = "none";
            }
          }}
        >
          {isActive && (
            <div style={{
              position: 'absolute',
              left: -3,
              width: 6,
              height: 26,
              background: T.primary,
              borderRadius: 12,
              boxShadow: `0 0 25px ${T.primary}, 0 0 50px ${T.primary}55`
            }} />
          )}
          <span
            onClick={(e) => {
              if (!hasChildren) return;
              e.stopPropagation();
              onToggle(node.id);
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 18,
              height: 18,
              marginLeft: -4,
              flexShrink: 0,
              borderRadius: 6,
              cursor: hasChildren ? "pointer" : "default",
            }}
          >
            <ChevronRight
              size={14}
              style={{
                opacity: hasChildren ? 0.4 : 0,
                transform: isOpen ? "rotate(90deg)" : "none",
                transition: "transform 400ms cubic-bezier(0.23, 1, 0.32, 1)",
                color: isActive ? T.primary : T.muted,
              }}
            />
          </span>
          <Icon size={18} strokeWidth={isActive ? 2.8 : 1.8} style={{ 
            opacity: isActive ? 1 : 0.7,
            filter: isActive ? `drop-shadow(0 0 10px ${T.primary}55)` : "none"
          }} />
          <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1, position: 'relative', zIndex: 2 }}>
            <span style={{ 
              whiteSpace: "nowrap", 
              overflow: "hidden", 
              textOverflow: "ellipsis",
              letterSpacing: "-0.01em",
              textShadow: isActive ? `0 1px 2px rgba(0,0,0,0.15)` : "none"
            }}>
              {node.label}
            </span>
            {node.description && (
              <span style={{ 
                fontSize: 10, 
                color: isActive ? T.primary : T.muted,
                opacity: isActive ? 1 : 0.5, 
                fontWeight: isActive ? 600 : 500, 
                whiteSpace: 'nowrap' 
              }}>
                {node.description}
              </span>
            )}
          </div>
          {node.badge && (
            <span style={{
              fontSize: 9,
              fontWeight: 800,
              padding: "2px 6px",
              background: isActive ? T.primary : "rgba(0,0,0,0.06)",
              color: isActive ? "#fff" : T.muted,
              borderRadius: 6,
              marginLeft: 'auto',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              zIndex: 2
            }}>
              {node.badge}
            </span>
          )}
          
          {/* MATERIAL TEXTURE OVERLAY */}
          {isActive && (
            <div style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 16,
              background: `
                linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 50%, rgba(0,0,0,0.05) 100%),
                radial-gradient(circle at 1px 1px, rgba(255,255,255,0.05) 1px, transparent 0)
              `,
              backgroundSize: "100% 100%, 3px 3px",
              pointerEvents: 'none',
              zIndex: 1,
              opacity: 0.6
            }} />
          )}
        </button>
      </div>
      {hasChildren && isOpen && (
        <div style={{ 
          display: "flex", 
          flexDirection: "column", 
          gap: 1, 
          padding: "2px 0 12px",
          marginLeft: 26,
          borderLeft: `1.5px solid rgba(0,0,0,0.04)`,
          background: 'rgba(0,0,0,0.005)',
          borderRadius: '0 0 16px 16px'
        }}>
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

      const allChildren = [...apiChildren, ...customChildren];
      
      // If empty, add a "Quick Add" placeholder to show it's expandable
      if (allChildren.length === 0) {
        allChildren.push({
          id: "departments/new",
          label: "Add Department...",
          icon: Plus,
          path: "/departments", // Navigate to main page to add
        });
      }

      return { ...n, children: allChildren };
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

      {/* ── Floating sidebar (Neo-Modern Permanent Style) ── */}
      <div
        style={{
          position: "fixed",
          left: sidebar.pos.x,
          top: sidebar.pos.y,
          width: sidebar.width,
          background: "rgba(255, 255, 255, 0.45)",
          backdropFilter: "blur(40px) saturate(180%)",
          WebkitBackdropFilter: "blur(40px) saturate(180%)",
          border: `1px solid rgba(255, 255, 255, 0.4)`,
          borderRadius: 26,
          boxShadow: "0 20px 80px rgba(0,0,0,0.1), 0 0 0 1px rgba(0,0,0,0.02)",
          overflow: "hidden",
          transition: "transform 300ms cubic-bezier(0.23, 1, 0.32, 1)",
          zIndex: 50,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header (Organic Permanent) */}
        <div
          onMouseDown={sidebar.startDrag}
          style={{
            display: "flex",
            alignItems: "center",
            padding: "32px 36px 24px",
            background: "transparent",
            userSelect: "none",
            cursor: "grab",
          }}
        >
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 12, 
            flex: 1,
          }}>
            <img 
              src="/air-algerie-logo.svg" 
              alt="Air Algérie" 
              style={{ 
                height: 32, 
                width: 'auto', 
                objectFit: 'contain',
                filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.05))"
              }} 
            />
          </div>
        </div>

        {/* Navigation Body */}
        <div
          style={{
            padding: "16px 20px 24px",
            maxHeight: "80vh",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 4,
            flex: 1,
          }}
          className="sidebar-scroll"
        >
          <style>{`
            .sidebar-scroll::-webkit-scrollbar { width: 4px; }
            .sidebar-scroll::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.05); borderRadius: 10px; }
            .sidebar-scroll:hover::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); }
          `}</style>
          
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
                  transition: "opacity 200ms",
                }}
              >
                {showAbove && (
                  <div style={{ position: "absolute", left: 16, right: 16, top: -2, height: 3, background: T.primary, borderRadius: 10, zIndex: 10 }} />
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
                  <div style={{ position: "absolute", left: 16, right: 16, bottom: -2, height: 3, background: T.primary, borderRadius: 10, zIndex: 10 }} />
                )}
              </div>
            );
          })}
        </div>

        {/* Neo-Modern Footer */}
        {!sidebar.collapsed && (
          <div style={{ 
            padding: "20px 24px", 
            display: "flex", 
            justifyContent: "center" 
          }}>
            <button 
              onClick={() => navigate("/settings")}
              style={{ 
                background: "rgba(0,0,0,0.03)", 
                border: "none", 
                cursor: "pointer", 
                color: location.pathname === "/settings" ? T.primary : T.muted,
                padding: "8px 16px",
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontFamily: sans,
                fontSize: 12,
                fontWeight: 600,
                transition: "all 300ms ease",
                boxShadow: location.pathname === "/settings" ? `0 4px 12px ${T.primary}22` : "none"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = T.primary;
                e.currentTarget.style.color = "#fff";
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(0,0,0,0.03)";
                e.currentTarget.style.color = T.muted;
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              <Settings size={14} />
              <span>Preferences</span>
            </button>
          </div>
        )}

        {/* Resize handle */}
        {!sidebar.collapsed && (
          <div
            onMouseDown={sidebar.startResize}
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: 4,
              height: "100%",
              cursor: "col-resize",
              background: "transparent",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = T.border)}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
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

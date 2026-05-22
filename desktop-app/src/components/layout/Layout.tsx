import React, { useEffect, useMemo, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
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
  Calculator,
  GraduationCap,
  Clock,
  Download,
} from "lucide-react";
import { type TreeNode } from "../../hooks/useSidebar";
import { T, sans } from "../../lib/tokens";
import { useCustomDepartments } from "../../lib/departments";
import AddDepartmentDialog from "../features/AddDepartmentDialog";
import { StatusPill } from "./StatusPill";
import { FloatingNav } from "./FloatingNav";
import { NotesFab } from "../notes/NotesFab";
import { ReminderPopup } from "../notes/ReminderPopup";
import { useAppPrefetch, AppLoadingScreen } from "./AppLoader";
import "./Layout.css";

/* ── Nav data ────────────────────────────────────────────────────────── */
const HOME: TreeNode = {
  id: "dashboard",
  label: "Dashboard",
  icon: LayoutDashboard,
  path: "/dashboard",
};

const BASE_GROUP_MAIN: TreeNode[] = [
  { id: "departments", label: "Departments", icon: Building2, path: "/departments", children: [] },
  { id: "employees",   label: "Employees",   icon: Users,     path: "/employees"   },
  { id: "budget",      label: "Budget",      icon: Wallet,    path: "/budget"      },
];

const GROUP_REPORTS: TreeNode[] = [
  { id: "realisation", label: "Realisation", icon: CheckSquare, path: "/realisation" },
  { id: "reports",     label: "Reports",     icon: FileText,    path: "/reports"     },
];

const GROUP_TOOLS: TreeNode[] = [
  { id: "ate",          label: "ATE Dashboard", icon: Activity,      path: "/ate"          },
  { id: "ate/budget",    label: "ATE Modules",   icon: Calculator,    path: "/ate/budget"    },
  { id: "ate/teachers",  label: "ATE Teachers",  icon: GraduationCap, path: "/ate/teachers"  },
  { id: "ate/sessions",  label: "ATE Sessions",  icon: Clock,         path: "/ate/sessions"  }
];

const SETTINGS_TAB: TreeNode[] = [
  { id: "import",      label: "Import",      icon: Download, path: "/import"      },
  { id: "settings", label: "Settings", icon: Settings, path: "/settings" }
];

/* ── Layout ──────────────────────────────────────────────────────────── */
const Layout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const customDepts = useCustomDepartments();
  const { ready, loaded, total, current } = useAppPrefetch();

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
    () => [HOME, ...(groupMain || []), ...GROUP_REPORTS, ...GROUP_TOOLS, ...SETTINGS_TAB],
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


  if (!ready) {
    return <AppLoadingScreen loaded={loaded} total={total} current={current} />;
  }

  return (
    <div style={{ minHeight: "100vh", background: T.bg, position: "relative" }}>
      <StatusPill />
      <FloatingNav
        homeTab={HOME}
        groupMain={groupMain || []}
        groupReports={GROUP_TOOLS || []}
        groupTools={GROUP_REPORTS || []}
        settingsTab={SETTINGS_TAB || []}
        activePath={location.pathname}
        onNavigate={navigate}
        onContextMenu={(node, x, y) => {
          if (node.id !== "departments") return;
          setMenu({ node, x, y });
        }}
      />

      <main style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "relative"
      }}>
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
            boxShadow: "var(--shadow-xl)",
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
      <NotesFab />
      <ReminderPopup />
    </div>
  );
};

export default Layout;

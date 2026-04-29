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
} from "lucide-react";
import { type TreeNode } from "../../hooks/useSidebar";
import { T, sans } from "../../lib/tokens";
import { useCustomDepartments } from "../../lib/departments";
import AddDepartmentDialog from "../features/AddDepartmentDialog";
import { StatusPillLeft, StatusPillRight } from "./StatusPill";
import { FloatingNav } from "./FloatingNav";
import "./Layout.css";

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
      { id: "ate/sessions",  label: "Sessions",  path: "/ate/sessions"  }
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


  return (
    <div style={{ minHeight: "100vh", background: T.bg, position: "relative" }}>
      <StatusPillLeft />
      <StatusPillRight />
      <FloatingNav
        homeTab={HOME}
        groupMain={groupMain}
        groupTools={GROUP_TOOLS}
        settingsTab={SETTINGS_TAB}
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
        paddingTop: 80,
        paddingBottom: 80,
        minHeight: "100vh",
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

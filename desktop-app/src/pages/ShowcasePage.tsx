import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  ChevronRight,
  File,
  Folder,
  FolderOpen,
  GripVertical,
  Home,
  Info,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { T, serif, sans, mono } from "../lib/tokens";
import {
  useSidebar,
  flattenIds,
  type TreeNode,
  type Bounds,
} from "../hooks/useSidebar";

/* ── Demo tree ────────────────────────────────────────────────────────── */
const TREE: TreeNode[] = [
  { id: "home", label: "Home", icon: Home },
  {
    id: "about",
    label: "About",
    icon: Info,
    children: [
      { id: "about/bio", label: "Biography" },
      { id: "about/contact", label: "Contact", icon: Mail },
    ],
  },
  {
    id: "work",
    label: "Work",
    icon: Briefcase,
    children: [
      { id: "work/projects", label: "Projects" },
      {
        id: "work/case-studies",
        label: "Case Studies",
        children: [
          { id: "work/case-studies/2024", label: "2024" },
          { id: "work/case-studies/2025", label: "2025" },
        ],
      },
    ],
  },
];

/* ── Rendered sidebar chrome (consumes the hook) ──────────────────────── */
type SidebarProps = ReturnType<typeof useSidebar> & { tree: TreeNode[] };

function TreeRow({
  node,
  depth,
  sidebar,
}: {
  node: TreeNode;
  depth: number;
  sidebar: SidebarProps;
}) {
  const hasChildren = !!node.children?.length;
  const isOpen = sidebar.expanded.has(node.id);
  const isSelected = sidebar.selected === node.id;
  const Icon = node.icon ?? (hasChildren ? (isOpen ? FolderOpen : Folder) : File);

  const onClick = () => {
    if (hasChildren) sidebar.toggleFolder(node.id);
    sidebar.select(node.id);
  };

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          width: "100%",
          padding: `6px 10px 6px ${10 + depth * 14}px`,
          borderRadius: 8,
          border: "none",
          cursor: "pointer",
          background: isSelected ? "oklch(0.95 0.02 35)" : "transparent",
          color: isSelected ? T.primary : T.ink2,
          fontFamily: sans,
          fontSize: 13,
          fontWeight: isSelected ? 600 : 500,
          textAlign: "left",
          transition: "background 140ms",
        }}
        onMouseEnter={(e) => {
          if (!isSelected) e.currentTarget.style.background = T.elevated;
        }}
        onMouseLeave={(e) => {
          if (!isSelected) e.currentTarget.style.background = "transparent";
        }}
      >
        <ChevronRight
          size={12}
          style={{
            opacity: hasChildren ? 1 : 0,
            transform: isOpen ? "rotate(90deg)" : "none",
            transition: "transform 160ms",
            color: T.muted,
            flexShrink: 0,
          }}
        />
        <Icon size={14} />
        <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {node.label}
        </span>
      </button>
      {hasChildren && isOpen && (
        <div>
          {node.children!.map((child) => (
            <TreeRow key={child.id} node={child} depth={depth + 1} sidebar={sidebar} />
          ))}
        </div>
      )}
    </>
  );
}

function DemoSidebar({ sidebar, tree }: { sidebar: SidebarProps; tree: TreeNode[] }) {
  const { pos, width, collapsed, startDrag, startResize, toggleCollapsed } = sidebar;
  const renderWidth = collapsed ? 56 : width;

  return (
    <div
      style={{
        position: "absolute",
        left: pos.x,
        top: pos.y,
        width: renderWidth,
        background: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 14,
        boxShadow: "0 10px 30px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)",
        overflow: "hidden",
        transition: "width 180ms cubic-bezier(.34,1.56,.64,1)",
      }}
    >
      {/* Header (drag handle) */}
      <div
        onMouseDown={startDrag}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 12px",
          borderBottom: `1px solid ${T.border}`,
          cursor: "move",
          userSelect: "none",
          background: T.elevated,
        }}
      >
        <GripVertical size={14} style={{ color: T.muted }} />
        {!collapsed && (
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
          onClick={toggleCollapsed}
          title={collapsed ? "Expand" : "Collapse"}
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
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >
          {collapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
        </button>
      </div>

      {/* Body */}
      {!collapsed && (
        <div style={{ padding: 6, maxHeight: 360, overflowY: "auto" }}>
          {tree.map((node) => (
            <TreeRow key={node.id} node={node} depth={0} sidebar={sidebar} />
          ))}
        </div>
      )}

      {/* Resize handle */}
      {!collapsed && (
        <div
          onMouseDown={startResize}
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
          onMouseEnter={(e) => (e.currentTarget.style.background = `${T.border}`)}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        />
      )}
    </div>
  );
}

/* ── Small helpers for the surrounding page ──────────────────────────── */
const Telemetry = ({ label, value }: { label: string; value: string }) => (
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "baseline",
      gap: 12,
      padding: "10px 14px",
      borderBottom: `1px solid ${T.border}`,
    }}
  >
    <span
      style={{
        fontFamily: mono,
        fontSize: 10,
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.14em",
        color: T.muted,
      }}
    >
      {label}
    </span>
    <span style={{ fontFamily: mono, fontSize: 12, color: T.ink, fontVariantNumeric: "tabular-nums" }}>
      {value}
    </span>
  </div>
);

const FeatureCard = ({ title, body }: { title: string; body: string }) => (
  <div
    style={{
      background: T.surface,
      border: `1px solid ${T.border}`,
      borderRadius: 12,
      padding: 16,
    }}
  >
    <div style={{ fontFamily: sans, fontSize: 13, fontWeight: 600, color: T.ink, marginBottom: 6 }}>
      {title}
    </div>
    <div style={{ fontFamily: sans, fontSize: 12.5, color: T.ink2, lineHeight: 1.55 }}>{body}</div>
  </div>
);

/* ── Main page ───────────────────────────────────────────────────────── */
const ARTBOARD_W = 820;
const ARTBOARD_H = 520;

export default function ShowcasePage() {
  const navigate = useNavigate();
  const artboardRef = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState<Bounds>({ w: ARTBOARD_W, h: ARTBOARD_H });

  useEffect(() => {
    if (!artboardRef.current) return;
    const el = artboardRef.current;
    const update = () => setBounds({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const sidebar = useSidebar({
    bounds,
    initialPos: { x: 32, y: 32 },
    initialWidth: 260,
  });

  const allIds = useMemo(() => flattenIds(TREE), []);
  const expandedList = useMemo(
    () => Array.from(sidebar.expanded).join(", ") || "∅",
    [sidebar.expanded]
  );

  return (
    <div style={{ background: T.bg, margin: "-32px -36px", minHeight: "calc(100vh - 64px)" }}>
      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "48px 56px 80px" }}>
        {/* Header */}
        <button
          onClick={() => navigate(-1)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontFamily: mono,
            fontSize: 10,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.12em",
            color: T.muted,
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "6px 0",
            marginBottom: 20,
          }}
        >
          <ArrowLeft size={14} /> Back
        </button>

        <div style={{ marginBottom: 40 }}>
          <div
            style={{
              fontFamily: mono,
              fontSize: 10,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.24em",
              color: T.muted,
              marginBottom: 10,
            }}
          >
            Hook · Showcase
          </div>
          <h1
            style={{
              fontFamily: serif,
              fontSize: 56,
              lineHeight: 0.98,
              letterSpacing: "-0.015em",
              margin: "0 0 16px",
              fontWeight: 400,
              color: T.ink,
            }}
          >
            use<span style={{ fontStyle: "italic", color: T.primary }}>Sidebar</span>
          </h1>
          <p
            style={{
              fontFamily: sans,
              fontSize: 15,
              color: T.ink2,
              lineHeight: 1.6,
              maxWidth: 620,
              margin: 0,
            }}
          >
            State + handlers for a floating sidebar: folder expansion, selection, draggable position,
            resizable width, and collapsed mode. The chrome is rendered by the consumer — the hook
            only owns behaviour.
          </p>
        </div>

        {/* Feature grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
            marginBottom: 40,
          }}
        >
          <FeatureCard
            title="Selection"
            body="select(id) sets the active row. selected reflects the current id."
          />
          <FeatureCard
            title="Folder expansion"
            body="toggleFolder(id) flips a node in a Set. expanded is the live Set."
          />
          <FeatureCard
            title="Drag"
            body="startDrag on the header. Clamps to bounds if provided. [data-no-drag] children opt out."
          />
          <FeatureCard
            title="Resize"
            body="startResize on the right edge. Clamped by minWidth / maxWidth."
          />
          <FeatureCard
            title="Collapse"
            body="toggleCollapsed flips a boolean. The consumer decides what shrinks."
          />
        </div>

        {/* Live demo + telemetry */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 280px",
            gap: 24,
            alignItems: "start",
          }}
        >
          {/* Artboard */}
          <div>
            <div
              style={{
                fontFamily: mono,
                fontSize: 10,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.14em",
                color: T.muted,
                marginBottom: 10,
              }}
            >
              Live artboard · drag, resize, click
            </div>
            <div
              ref={artboardRef}
              style={{
                position: "relative",
                width: "100%",
                height: ARTBOARD_H,
                background:
                  "repeating-linear-gradient(45deg, transparent 0 12px, rgba(24,22,15,0.025) 12px 13px)",
                border: `1px solid ${T.border}`,
                borderRadius: 16,
                overflow: "hidden",
              }}
            >
              <DemoSidebar sidebar={sidebar} tree={TREE} />
            </div>
          </div>

          {/* Telemetry */}
          <div
            style={{
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderRadius: 14,
              overflow: "hidden",
              position: "sticky",
              top: 24,
            }}
          >
            <div
              style={{
                padding: "12px 14px",
                borderBottom: `1px solid ${T.border}`,
                background: T.elevated,
                fontFamily: mono,
                fontSize: 10,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.14em",
                color: T.muted,
              }}
            >
              State
            </div>
            <Telemetry label="selected" value={sidebar.selected} />
            <Telemetry label="collapsed" value={String(sidebar.collapsed)} />
            <Telemetry label="width" value={`${Math.round(sidebar.width)}px`} />
            <Telemetry
              label="pos"
              value={`${Math.round(sidebar.pos.x)}, ${Math.round(sidebar.pos.y)}`}
            />
            <Telemetry label="bounds" value={bounds ? `${bounds.w}×${bounds.h}` : "none"} />
            <div style={{ padding: "10px 14px", borderBottom: `1px solid ${T.border}` }}>
              <div
                style={{
                  fontFamily: mono,
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.14em",
                  color: T.muted,
                  marginBottom: 4,
                }}
              >
                expanded
              </div>
              <div
                style={{
                  fontFamily: mono,
                  fontSize: 11,
                  color: T.ink,
                  lineHeight: 1.5,
                  wordBreak: "break-all",
                }}
              >
                {expandedList}
              </div>
            </div>
            <div style={{ padding: "10px 14px" }}>
              <div
                style={{
                  fontFamily: mono,
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.14em",
                  color: T.muted,
                  marginBottom: 4,
                }}
              >
                flattenIds
              </div>
              <div style={{ fontFamily: mono, fontSize: 11, color: T.ink2, lineHeight: 1.5 }}>
                {allIds.length} ids
              </div>
            </div>
          </div>
        </div>

        {/* API reference */}
        <div style={{ marginTop: 56 }}>
          <div
            style={{
              fontFamily: mono,
              fontSize: 10,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.14em",
              color: T.muted,
              marginBottom: 10,
            }}
          >
            Signature
          </div>
          <pre
            style={{
              margin: 0,
              padding: 20,
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderRadius: 14,
              fontFamily: mono,
              fontSize: 12,
              color: T.ink,
              lineHeight: 1.65,
              overflowX: "auto",
            }}
          >{`const {
  selected, select,          // string · (id) => void
  expanded, toggleFolder,    // Set<string> · (id) => void
  pos, startDrag,            // { x, y } · onMouseDown handler
  width, startResize,        // number · onMouseDown handler
  collapsed, toggleCollapsed // boolean · () => void
} = useSidebar({
  initialSelected: "home",
  initialExpanded: ["about", "work"],
  initialPos: { x: 40, y: 40 },
  initialWidth: 260,
  minWidth: 200,
  maxWidth: 420,
  bounds: { w, h },          // optional clamp for drag
});`}</pre>
        </div>
      </main>
    </div>
  );
}

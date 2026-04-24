import React, { useCallback, useState } from "react";

export type TreeNode = {
  id: string;
  label: string;
  path?: string;
  icon?: React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>;
  children?: TreeNode[];
  badge?: string;
  description?: string;
};

export function flattenIds(tree: TreeNode[]): string[] {
  const out: string[] = [];
  const walk = (nodes: TreeNode[]) =>
    nodes.forEach((n) => {
      out.push(n.id);
      if (n.children) walk(n.children);
    });
  walk(tree);
  return out;
}

export type Bounds = { w: number; h: number } | undefined;

export type UseSidebarOpts = {
  initialSelected?: string;
  initialExpanded?: string[];
  initialPos?: { x: number; y: number };
  initialWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  bounds?: Bounds;
};

export function useSidebar({
  initialSelected = "home",
  initialExpanded = [],
  initialPos = { x: 0, y: 0 },
  initialWidth = 260,
  minWidth = 200,
  maxWidth = 420,
  bounds,
}: UseSidebarOpts = {}) {
  const [selected, setSelected] = useState(initialSelected);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(initialExpanded));
  const [pos, setPos] = useState(initialPos);
  const [width, setWidth] = useState(initialWidth);
  const [collapsed, setCollapsed] = useState(false);

  const toggleFolder = useCallback((id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const select = useCallback((id: string) => setSelected(id), []);

  const startDrag = useCallback(
    (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest("[data-no-drag]")) return;
      e.preventDefault();
      const startX = e.clientX;
      const startY = e.clientY;
      const origin = { ...pos };
      const onMove = (ev: MouseEvent) => {
        let nx = origin.x + (ev.clientX - startX);
        let ny = origin.y + (ev.clientY - startY);
        if (bounds) {
          nx = Math.max(8, Math.min(bounds.w - width - 8, nx));
          ny = Math.max(8, Math.min(bounds.h - 80, ny));
        }
        setPos({ x: nx, y: ny });
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [pos, width, bounds]
  );

  const startResize = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const origin = width;
      const onMove = (ev: MouseEvent) => {
        const nw = Math.max(minWidth, Math.min(maxWidth, origin + (ev.clientX - startX)));
        setWidth(nw);
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [width, minWidth, maxWidth]
  );

  const toggleCollapsed = useCallback(() => setCollapsed((c) => !c), []);

  return {
    selected,
    select,
    expanded,
    setExpanded,
    toggleFolder,
    pos,
    startDrag,
    width,
    startResize,
    collapsed,
    toggleCollapsed,
  };
}

export type UseSidebarReturn = ReturnType<typeof useSidebar>;

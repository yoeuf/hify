// Shared sidebar behavior — state for expanded folders, selection,
// position (dragging), width (resizing), and collapsed.
//
// Returns props + handlers for whoever wants to render the chrome.

function flattenIds(tree) {
  const out = [];
  const walk = (nodes) => nodes.forEach(n => {
    out.push(n.id);
    if (n.children) walk(n.children);
  });
  walk(tree);
  return out;
}

function useSidebar({
  initialSelected = 'home',
  initialExpanded = ['about', 'work', 'work/case-studies'],
  initialPos = { x: 40, y: 40 },
  initialWidth = 260,
  minWidth = 200,
  maxWidth = 420,
  bounds, // {w, h} — artboard bounds for clamping drag
} = {}) {
  const [selected, setSelected] = React.useState(initialSelected);
  const [expanded, setExpanded] = React.useState(new Set(initialExpanded));
  const [pos, setPos] = React.useState(initialPos);
  const [width, setWidth] = React.useState(initialWidth);
  const [collapsed, setCollapsed] = React.useState(false);

  const toggleFolder = React.useCallback((id) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const select = React.useCallback((id) => setSelected(id), []);

  // Drag by header. onMouseDown returns a handler you attach to the header.
  const startDrag = React.useCallback((e) => {
    // don't drag when clicking a button inside the header
    if (e.target.closest('[data-no-drag]')) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const origin = { ...pos };
    const onMove = (ev) => {
      let nx = origin.x + (ev.clientX - startX);
      let ny = origin.y + (ev.clientY - startY);
      if (bounds) {
        nx = Math.max(8, Math.min(bounds.w - width - 8, nx));
        ny = Math.max(8, Math.min(bounds.h - 80, ny));
      }
      setPos({ x: nx, y: ny });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [pos, width, bounds]);

  // Resize handle on right edge
  const startResize = React.useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const origin = width;
    const onMove = (ev) => {
      const nw = Math.max(minWidth, Math.min(maxWidth, origin + (ev.clientX - startX)));
      setWidth(nw);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [width, minWidth, maxWidth]);

  const toggleCollapsed = React.useCallback(() => setCollapsed(c => !c), []);

  return {
    selected, select,
    expanded, toggleFolder,
    pos, startDrag,
    width, startResize,
    collapsed, toggleCollapsed,
  };
}

window.useSidebar = useSidebar;
window.flattenIds = flattenIds;

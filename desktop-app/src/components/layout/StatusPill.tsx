import { Globe, Power, Loader2, ExternalLink, LogOut } from "lucide-react";
import { T, mono } from "../../lib/tokens";
import { useLiveTime } from "../../hooks/useLiveTime";
import { useWebApp } from "../../hooks/useWebApp";
import { useAuthStore } from "../../store/auth";
import "./Layout.css";

function Sep() {
  return <div style={{ width: 1, height: 20, background: T.border, margin: "0 2px", flexShrink: 0 }} />;
}

export function StatusPillLeft() {
  const { day, time } = useLiveTime();
  return (
    <div
      className="hify-glass"
      style={{
        position: "fixed",
        top: 20,
        left: 20,
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        height: 52,
        padding: "0 20px",
        borderRadius: 20,
        boxShadow: "0 20px 60px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.03)",
      }}
    >
      <div
        style={{
          display: "flex", alignItems: "center", gap: 12,
          userSelect: "none", flexShrink: 0,
        }}
      >
        <span
          style={{
            fontFamily: mono, fontSize: 8, fontWeight: 700, color: T.primary,
            textTransform: "uppercase", letterSpacing: "0.14em",
          }}
        >
          {day}
        </span>
        <div style={{ width: 1, height: 16, background: T.border }} />
        <span
          style={{
            fontFamily: mono, fontSize: 14, fontWeight: 700,
            color: T.ink, fontVariantNumeric: "tabular-nums",
          }}
        >
          {time}
        </span>
      </div>
    </div>
  );
}

export function StatusPillRight() {
  const { state: webState, toggle: webToggle, openInBrowser } = useWebApp();
  const logout = useAuthStore((s) => s.logout);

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
      className="hify-glass"
      style={{
        position: "fixed",
        top: 20,
        right: 20,
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        gap: 4,
        height: 52,
        padding: "0 10px",
        borderRadius: 20,
        boxShadow: "0 20px 60px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.03)",
      }}
    >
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
  );
}

// Keeping StatusPill for backward compatibility if needed, but not using it in Layout
export function StatusPill() { return <StatusPillRight />; }

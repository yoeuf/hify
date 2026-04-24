import { useEffect, useRef, useState } from "react";
import { Clock, ExternalLink, Globe, Loader2, LogOut, Power } from "lucide-react";
import { T, mono, sans } from "../lib/tokens";
import { useAuthStore } from "../store/auth";

const ADMIN_API = "http://localhost:3001";
const WEB_APP_URL = "http://localhost:5173";
const POLL_FAST_MS = 1500;
const POLL_SLOW_MS = 5000;

type State = "online" | "offline" | "starting" | "stopping" | "unknown";
type LiveTime = { day: string; time: string };

function useLiveTime(): LiveTime {
  const [value, setValue] = useState(() => formatTime(new Date()));
  useEffect(() => {
    const tick = () => setValue(formatTime(new Date()));
    tick();
    const now = new Date();
    const msToNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const timeoutId = setTimeout(() => {
      tick();
      intervalId = setInterval(tick, 60_000);
    }, msToNextMinute);
    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, []);
  return value;
}

function formatTime(d: Date): LiveTime {
  const day = new Intl.DateTimeFormat("fr-FR", { weekday: "short" }).format(d);
  const time = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
  return { day: day.replace(".", ""), time };
}

export default function WebAppToggle() {
  const [state, setState] = useState<State>("unknown");
  const { day, time } = useLiveTime();
  const logout = useAuthStore((s) => s.logout);
  const cancelled = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

    const schedule = (delay: number) => {
      timer.current = setTimeout(loop, delay);
    };
    const loop = async () => {
      const online = await ping();
      if (cancelled.current) return;
      const transitioning = stateRef.current === "starting" || stateRef.current === "stopping";
      schedule(transitioning || online === false ? POLL_FAST_MS : POLL_SLOW_MS);
    };

    loop();
    return () => {
      cancelled.current = true;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const stateRef = useRef<State>(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const start = async () => {
    setState("starting");
    try {
      await fetch(`${ADMIN_API}/api/webapp/start`, { method: "POST" });
    } catch {
      setState("offline");
    }
  };

  const stop = async () => {
    setState("stopping");
    try {
      await fetch(`${ADMIN_API}/api/webapp/stop`, { method: "POST" });
    } catch {
      setState("online");
    }
  };

  const onToggle = () => {
    if (state === "starting" || state === "stopping") return;
    if (state === "online") void stop();
    else void start();
  };

  const isOn = state === "online";
  const isBusy = state === "starting" || state === "stopping";
  const dotColor = isOn ? "#22c55e" : isBusy ? T.primary : "#b8b3a4";
  const label =
    state === "online" ? "Online" :
    state === "starting" ? "Starting…" :
    state === "stopping" ? "Stopping…" :
    state === "offline" ? "Offline" :
    "…";

  return (
    <div
      style={{
        position: "fixed",
        top: 24,
        right: 24,
        zIndex: 60,
        display: "flex",
        alignItems: "center",
        gap: 10,
      }}
    >
      {/* ── Clock ─────────────────────────────────────────────────── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          padding: "0 12px",
          height: 56, // Same as the Toggle container (44 button + 12 padding)
          background: T.surface,
          border: `1px solid ${T.border}`,
          borderRadius: 14,
          boxShadow: "0 10px 30px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)",
          userSelect: "none",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", lineHeight: 1 }}>
          <span
            style={{
              fontFamily: mono,
              fontSize: 9,
              fontWeight: 700,
              color: T.primary,
              textTransform: "uppercase",
              letterSpacing: "0.14em",
              marginBottom: 3,
            }}
          >
            {day}
          </span>
          <span
            style={{
              fontFamily: mono,
              fontSize: 13,
              fontWeight: 700,
              color: T.ink,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {time}
          </span>
        </div>
      </div>

      {/* ── Web App Toggle ────────────────────────────────────────── */}
      <div
        style={{
          display: "flex",
          alignItems: "stretch",
          gap: 6,
          padding: 6,
          background: T.surface,
          border: `1px solid ${T.border}`,
          borderRadius: 14,
          boxShadow: "0 10px 30px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)",
        }}
      >
        <button
          type="button"
          onClick={onToggle}
          disabled={isBusy}
          title={
            isOn
              ? "Click to stop the web app (port 5173)"
              : isBusy
                ? "Working…"
                : "Click to start the web app (port 5173)"
          }
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 12px",
            background: "transparent",
            border: "none",
            borderRadius: 10,
            cursor: isBusy ? "wait" : "pointer",
            fontFamily: sans,
            color: T.ink,
            transition: "background 140ms",
          }}
          onMouseEnter={(e) => {
            if (!isBusy) e.currentTarget.style.background = T.elevated;
          }}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: isOn ? "rgba(34,197,94,0.12)" : isBusy ? "oklch(0.95 0.02 35)" : T.elevated,
              color: isOn ? "#22c55e" : isBusy ? T.primary : T.muted,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {isBusy ? (
              <Loader2 size={14} style={{ animation: "wat-spin 0.7s linear infinite" }} />
            ) : isOn ? (
              <Globe size={14} />
            ) : (
              <Power size={14} />
            )}
          </span>
          <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.1, alignItems: "flex-start" }}>
            <span
              style={{
                fontFamily: mono,
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: dotColor,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: dotColor,
                  animation: isBusy ? "wat-pulse 1s ease infinite" : "none",
                }}
              />
              {label}
            </span>
            <span
              style={{
                fontFamily: mono,
                fontSize: 12,
                fontWeight: 700,
                color: T.ink,
                fontVariantNumeric: "tabular-nums",
                marginTop: 4,
              }}
            >
              localhost:5173
            </span>
          </span>
        </button>

        {isOn && (
          <button
            type="button"
            onClick={async () => {
              try {
                const { invoke } = await import("@tauri-apps/api/core");
                await invoke("open_url", { url: WEB_APP_URL });
              } catch {
                window.open(WEB_APP_URL, "_blank", "noopener");
              }
            }}
            title="Open in browser"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 36,
              background: "transparent",
              border: "none",
              borderRadius: 10,
              cursor: "pointer",
              color: T.ink2,
              transition: "background 140ms, color 140ms",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = T.elevated;
              e.currentTarget.style.color = T.ink;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.color = T.ink2;
            }}
          >
            <ExternalLink size={14} />
          </button>
        )}
      </div>

      {/* ── Logout ────────────────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => logout()}
        title="Sign out"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 44, // Matched height
          height: 44, // Matched height
          background: T.surface,
          border: `1px solid ${T.border}`,
          borderRadius: 14,
          cursor: "pointer",
          color: T.muted,
          boxShadow: "0 10px 30px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)",
          transition: "all 140ms",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = T.elevated;
          e.currentTarget.style.color = "#ef4444";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = T.surface;
          e.currentTarget.style.color = T.muted;
        }}
      >
        <LogOut size={16} />
      </button>

      <style>{`
        @keyframes wat-spin { to { transform: rotate(360deg); } }
        @keyframes wat-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.35; } }
      `}</style>
    </div>
  );
}

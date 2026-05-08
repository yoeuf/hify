import { useState, useEffect, useRef } from "react";

const ADMIN_API = "http://localhost:3011";
const WEB_APP_URL = "http://localhost:5173";
const POLL_FAST_MS = 1500;
const POLL_SLOW_MS = 5000;

export type WebAppState = "online" | "offline" | "starting" | "stopping" | "unknown";

export function useWebApp() {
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

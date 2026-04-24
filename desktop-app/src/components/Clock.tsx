import { useEffect, useState } from "react";
import { Clock as ClockIcon } from "lucide-react";
import { T, mono } from "../lib/tokens";

function formatTime(d: Date) {
  const day = new Intl.DateTimeFormat("fr-FR", { weekday: "short" })
    .format(d)
    .replace(".", "");
  const time = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
  return { day, time };
}

export default function Clock() {
  const [{ day, time }, setVal] = useState(() => formatTime(new Date()));

  useEffect(() => {
    const tick = () => setVal(formatTime(new Date()));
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

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "8px 14px 8px 8px",
        background: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 14,
        boxShadow: "0 10px 30px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)",
      }}
    >
      <span
        style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          background: "oklch(0.95 0.02 35)",
          color: T.primary,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <ClockIcon size={14} />
      </span>
      <span
        style={{
          display: "flex",
          flexDirection: "column",
          lineHeight: 1.1,
          alignItems: "flex-start",
        }}
      >
        <span
          style={{
            fontFamily: mono,
            fontSize: 9,
            fontWeight: 700,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: T.muted,
            marginBottom: 4,
          }}
        >
          {day}
        </span>
        <span
          style={{
            fontFamily: mono,
            fontSize: 12,
            fontWeight: 700,
            color: T.ink,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {time}
        </span>
      </span>
    </div>
  );
}

import { useState, useEffect } from "react";

export type LiveTime = { day: string; time: string };

function formatTime(d: Date): LiveTime {
  const day = new Intl.DateTimeFormat("fr-FR", { weekday: "short" }).format(d);
  const time = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(d);
  return { day: day.replace(".", ""), time };
}

export function useLiveTime(): LiveTime {
  const [value, setValue] = useState(() => formatTime(new Date()));
  useEffect(() => {
    const tick = () => setValue(formatTime(new Date()));
    const now = new Date();
    const msToNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const timeoutId = setTimeout(() => {
      tick();
      intervalId = setInterval(tick, 60_000);
    }, msToNextMinute);
    return () => { clearTimeout(timeoutId); if (intervalId) clearInterval(intervalId); };
  }, []);
  return value;
}

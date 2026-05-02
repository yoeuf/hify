import React, { useEffect, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { useAuthStore } from "../../store/auth";
import { T, serif, sans, mono } from "../../lib/tokens";

const LABELS: Record<string, string> = {
  "years":               "Exercices",
  "departments":         "Directions",
  "employees":           "Personnel",
  "trainings":           "Formations",
  "training-assignments":"Plan de formation",
  "recurring-programs":  "Programmes ATE",
  "program-progress":    "Habilitations",
  "sessions":            "Séances",
  "teachers":            "Formateurs",
};

export function useAppPrefetch() {
  const token = useAuthStore((s) => s.token);

  const results = useQueries({
    queries: [
      { queryKey: ["years"],                queryFn: api.years.list },
      { queryKey: ["departments"],          queryFn: api.departments.list },
      { queryKey: ["employees"],            queryFn: api.employees.list },
      { queryKey: ["trainings"],            queryFn: api.trainings.list },
      { queryKey: ["training-assignments"], queryFn: api.trainingAssignments.list },
      { queryKey: ["recurring-programs"],   queryFn: api.recurringPrograms.list },
      { queryKey: ["program-progress"],     queryFn: api.programProgress.list },
      { queryKey: ["sessions"],             queryFn: api.sessions.list },
      { queryKey: ["teachers"],             queryFn: api.teachers.list },
    ],
  });

  const keys   = ["years","departments","employees","trainings","training-assignments","recurring-programs","program-progress","sessions","teachers"];
  const loaded = results.filter((r) => !r.isPending).length;
  const total  = results.length;
  const ready  = loaded === total;
  const current = keys[Math.min(loaded, total - 1)];

  return { ready, loaded, total, current };
}

export function AppLoadingScreen({ loaded, total, current }: { loaded: number; total: number; current: string }) {
  const pct = total > 0 ? loaded / total : 0;
  const [dots, setDots] = useState(".");

  useEffect(() => {
    const id = setInterval(() => setDots((d) => (d.length >= 3 ? "." : d + ".")), 420);
    return () => clearInterval(id);
  }, []);

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 9999,
      background: T.bg,
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      gap: 0,
    }}>
      {/* Logo / name */}
      <div style={{ marginBottom: 48, textAlign: "center" }}>
        <div style={{
          fontFamily: mono, fontSize: 10, fontWeight: 800,
          textTransform: "uppercase", letterSpacing: "0.28em",
          color: T.muted, marginBottom: 12,
        }}>
          Hify Admin
        </div>
        <h1 style={{
          fontFamily: serif, fontSize: 64, fontWeight: 400,
          letterSpacing: "-0.03em", margin: 0, lineHeight: 1,
          color: T.ink,
        }}>
          Chargement<span style={{ color: T.primary }}>{dots}</span>
        </h1>
      </div>

      {/* Progress bar */}
      <div style={{ width: 320 }}>
        <div style={{
          height: 3, borderRadius: 99,
          background: `${T.primary}18`,
          overflow: "hidden", marginBottom: 16,
        }}>
          <div style={{
            height: "100%", borderRadius: 99,
            background: T.primary,
            width: `${pct * 100}%`,
            transition: "width 350ms cubic-bezier(0.23,1,0.32,1)",
            boxShadow: `0 0 8px ${T.primary}80`,
          }} />
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontFamily: sans, fontSize: 12, color: T.muted }}>
            {LABELS[current] ?? current}
          </span>
          <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: T.primary }}>
            {loaded}/{total}
          </span>
        </div>
      </div>
    </div>
  );
}

import React, { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, LayoutDashboard } from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans } from "../../lib/tokens";
import { TrainingSection } from "./sections/TrainingSection";
import { RecurringSection } from "./sections/RecurringSection";
import { SessionsSection } from "./sections/SessionsSection";
import { PeopleSection } from "./sections/PeopleSection";

const CURRENT_YEAR = new Date().getFullYear();

export default function Dashboard() {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Data is already in cache from AppLoader — this just reads it
  const { data: yearList = [] } = useQuery({
    queryKey: ["years"],
    queryFn: api.years.list,
  });
  const years = [...yearList].sort((a, b) => a.value - b.value);
  const defaultYear = years.find((y) => y.value === CURRENT_YEAR) ?? years[years.length - 1] ?? null;
  const [selectedYear, setSelectedYear] = useState<typeof defaultYear>(null);
  const resolvedYear = selectedYear ?? defaultYear;

  const scroll = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 160, behavior: "smooth" });
  };

  const isCurrentYear = resolvedYear?.value === CURRENT_YEAR;

  return (
    <div style={{ minHeight: "100vh", paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ padding: "24px 0 40px" }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontFamily: sans, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.22em", color: T.muted, marginBottom: 10 }}>
              Tableau de bord
            </div>
            <h1 style={{ fontFamily: serif, fontSize: 72, lineHeight: 0.9, letterSpacing: "-0.03em", margin: 0, fontWeight: 400, color: T.ink }}>
              Vue <span style={{ fontStyle: "italic", color: T.primary }}>d'ensemble</span>
            </h1>
          </div>

          {/* Year selector */}
          {years.length > 0 && (
            <div style={{
              display: "flex", alignItems: "center", gap: 6,
              background: T.surface,
              borderRadius: 16,
              padding: "8px 10px",
              boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
            }}>
              <NavArrow dir="left" onClick={() => scroll(-1)} />

              <div
                ref={scrollRef}
                style={{
                  display: "flex", gap: 4, overflow: "hidden",
                  maxWidth: 320, scrollBehavior: "smooth",
                }}
              >
                {years.map((y) => {
                  const active = resolvedYear?.id === y.id;
                  return (
                    <button
                      key={y.id}
                      onClick={() => setSelectedYear(y)}
                      style={{
                        flexShrink: 0,
                        minWidth: 48, height: 40,
                        borderRadius: 10,
                        border: "none",
                        cursor: "pointer",
                        fontFamily: sans,
                        fontSize: 14,
                        fontWeight: 700,
                        transition: "all 200ms cubic-bezier(0.23,1,0.32,1)",
                        background: active
                          ? "linear-gradient(135deg, var(--primary), var(--primary-dark))"
                          : "rgba(255,255,255,0.07)",
                        color: active ? "#fff" : "rgba(255,255,255,0.5)",
                        boxShadow: active ? "0 4px 16px var(--primary-glow)" : "none",
                        transform: active ? "scale(1.05)" : "scale(1)",
                        padding: "0 12px",
                      }}
                    >
                      {y.value}
                    </button>
                  );
                })}
              </div>

              <NavArrow dir="right" onClick={() => scroll(1)} />
            </div>
          )}
        </div>

        {resolvedYear && (
          <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <LayoutDashboard size={13} style={{ color: T.muted }} />
              <span style={{ fontFamily: sans, fontSize: 13, color: T.ink2 }}>
                Données pour l'exercice <strong>{resolvedYear.value}</strong>
              </span>
            </div>
            {isCurrentYear && (
              <span style={{
                fontFamily: sans, fontSize: 10, fontWeight: 800,
                textTransform: "uppercase", letterSpacing: "0.1em",
                padding: "3px 10px", borderRadius: 99,
                background: `${T.primary}12`, color: T.primary,
                border: `1px solid ${T.primary}25`,
              }}>
                Année en cours
              </span>
            )}
          </div>
        )}
      </div>

      {/* Sections */}
      {!resolvedYear ? (
        <NoYears />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <TrainingSection yearId={resolvedYear.id!} />
          <RecurringSection />
          <SessionsSection />
          <PeopleSection yearValue={resolvedYear.value} />
        </div>
      )}
    </div>
  );
}

function NavArrow({ dir, onClick }: { dir: "left" | "right"; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        border: "none", cursor: "pointer",
        background: T.surface, color: T.ink,
        transition: "all 150ms",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.13)"; e.currentTarget.style.color = "#fff"; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.07)"; e.currentTarget.style.color = "rgba(255,255,255,0.5)"; }}
    >
      {dir === "left" ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
    </button>
  );
}

function NoYears() {
  return (
    <div style={{ textAlign: "center", padding: "80px 0" }}>
      <div style={{ fontFamily: serif, fontSize: 28, color: T.ink2, marginBottom: 8 }}>Aucun exercice fiscal</div>
      <div style={{ fontFamily: sans, fontSize: 14, color: T.muted }}>
        Importez un plan de formation pour créer un exercice.
      </div>
    </div>
  );
}

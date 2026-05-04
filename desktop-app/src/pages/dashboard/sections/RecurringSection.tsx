import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, ShieldCheck, ShieldAlert, ShieldX, AlertCircle } from "lucide-react";
import { api } from "../../../lib/api";
import { T, serif, sans, mono } from "../../../lib/tokens";
import { Section } from "./TrainingSection";
import { useTranslation } from "l_i18n";

const STALE = 5 * 60 * 1000;

type Mode = "expired" | "soon";

const TODAY = new Date().toISOString().slice(0, 10);
const IN_6M = new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export function RecurringSection() {
  const [mode, setMode] = useState<Mode>("expired");
  const { t } = useTranslation();

  const { data: programs = [], isLoading: l1 } = useQuery({ queryKey: ["recurring-programs"], queryFn: api.recurringPrograms.list, staleTime: STALE });
  const { data: progress = [], isLoading: l2 } = useQuery({ queryKey: ["program-progress"],  queryFn: api.programProgress.list,  staleTime: STALE });
  const { data: employees = [], isLoading: l3 } = useQuery({ queryKey: ["employees"],         queryFn: api.employees.list,         staleTime: STALE });
  const loading = l1 || l2 || l3;

  const atePrograms = useMemo(() => programs.filter((p) => p.target_group === "ate"), [programs]);

  const expired = useMemo(
    () => progress.filter((p) => p.expiry_date && p.expiry_date < TODAY),
    [progress]
  );
  const expiringSoon = useMemo(
    () => progress.filter((p) => p.expiry_date && p.expiry_date >= TODAY && p.expiry_date <= IN_6M),
    [progress]
  );
  const valid = useMemo(
    () => progress.filter((p) => p.expiry_date && p.expiry_date > IN_6M),
    [progress]
  );

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id!, e])), [employees]);
  const progMap = useMemo(() => new Map(programs.map((p) => [p.id!, p])), [programs]);

  const listItems = mode === "expired" ? expired : expiringSoon;

  // Group by employee so the same person doesn't repeat once per program
  const grouped = useMemo(() => {
    const map = new Map<number, typeof listItems>();
    for (const item of listItems) {
      if (!map.has(item.employee_id)) map.set(item.employee_id, []);
      map.get(item.employee_id)!.push(item);
    }
    // Sort: most affected (most programs) first
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [listItems]);

  const toggle = (
    <div style={{ display: "flex", gap: 0, borderRadius: 10, overflow: "hidden", border: `1px solid ${T.border}`, flexShrink: 0 }}>
      {(["expired", "soon"] as Mode[]).map((m) => (
        <button
          key={m}
          onClick={() => setMode(m)}
          style={{
            padding: "6px 14px", fontFamily: sans, fontSize: 11, fontWeight: 700,
            border: "none", cursor: "pointer",
            background: mode === m ? T.primary : "transparent",
            color: mode === m ? "#fff" : T.muted,
            textTransform: "uppercase", letterSpacing: "0.08em",
            transition: "all 150ms",
          }}
        >
          {m === "expired" ? t("dashboard.recurringExpired") : t("dashboard.recurringSoon")}
        </button>
      ))}
    </div>
  );

  const empWord  = grouped.length === 1 ? t("dashboard.recurringEmployee")     : t("dashboard.recurringEmployees");
  const habWord  = listItems.length === 1 ? t("dashboard.recurringHabilitation") : t("dashboard.recurringHabilitations");
  const modeWord = mode === "expired" ? t("dashboard.recurringExpiredLabel")    : t("dashboard.recurringExpiringLabel");

  return (
    <Section icon={<RefreshCw size={18} />} title={t("dashboard.recurringTitle")} subtitle={t("dashboard.recurringSubtitle")} action={toggle}>
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {[80, 50, 70].map((w, i) => <div key={i} style={{ height: 20, borderRadius: 8, width: `${w}%`, background: "var(--border)" }} />)}
        </div>
      ) : (
        <div style={{ display: "flex", gap: 24 }}>
          {/* Left: stats */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 200 }}>
            <StatRow icon={<RefreshCw size={14} />} color="#3b82f6" label={t("dashboard.recurringPrograms")} value={atePrograms.length} />
            <StatRow icon={<ShieldCheck size={14} />} color="var(--color-ok)" label={t("dashboard.recurringValid")} value={valid.length} />
            <StatRow icon={<AlertCircle size={14} />} color="var(--color-warn)" label={t("dashboard.recurringExpiringSoon")} value={expiringSoon.length} />
            <StatRow icon={<ShieldX size={14} />} color="var(--danger)" label={t("dashboard.recurringExpiredCount")} value={expired.length} />
          </div>

          {/* Right: list */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: 10, fontFamily: mono, fontWeight: 700, textTransform: "uppercase",
              letterSpacing: "0.14em", color: T.muted, marginBottom: 10,
            }}>
              {grouped.length} {empWord} · {listItems.length} {habWord} {modeWord}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 320, overflowY: "auto" }}>
              {grouped.slice(0, 80).map(([empId, items]) => {
                const emp = empMap.get(empId);
                const isExpired = mode === "expired";
                const dotColor = isExpired ? "var(--danger)" : "var(--color-warn)";
                const tagBg    = isExpired ? "rgba(239,68,68,0.1)" : "rgba(245,158,11,0.1)";
                const moduleWord = items.length > 1 ? t("dashboard.recurringModules") : t("dashboard.recurringModule");

                const earliestExpiry = items
                  .map(i => i.expiry_date ?? "")
                  .filter(Boolean)
                  .sort()[0] ?? "—";

                return (
                  <div key={empId} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "7px 12px",
                    borderBottom: `1px solid rgba(0,0,0,0.04)`,
                  }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: dotColor, flexShrink: 0 }} />

                    <span style={{ fontFamily: sans, fontSize: 12, fontWeight: 600, color: T.ink, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {emp?.name ?? `#${empId}`}
                    </span>

                    <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: dotColor, flexShrink: 0 }}>
                      {earliestExpiry}
                    </span>

                    <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, color: dotColor, padding: "2px 8px", borderRadius: 99, background: tagBg, flexShrink: 0 }}>
                      {items.length} {moduleWord}
                    </span>
                  </div>
                );
              })}
              {grouped.length === 0 && (
                <div style={{ textAlign: "center", padding: 32, color: T.muted, fontFamily: sans, fontSize: 13 }}>
                  <ShieldCheck size={32} style={{ margin: "0 auto 8px", color: "var(--color-ok)", display: "block" }} />
                  {t("dashboard.recurringNoItems")}
                </div>
              )}
              {grouped.length > 50 && (
                <div style={{ textAlign: "center", padding: "8px 0", fontFamily: sans, fontSize: 11, color: T.muted }}>
                  … {t("dashboard.recurringMoreEmployees").replace("{n}", String(grouped.length - 50))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}

function StatRow({ icon, color, label, value }: { icon: React.ReactNode; color: string; label: string; value: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", borderRadius: 12, border: `1px solid ${T.border}`, background: "rgba(0,0,0,0.015)" }}>
      <div style={{ color, flexShrink: 0 }}>{icon}</div>
      <div style={{ flex: 1, fontFamily: sans, fontSize: 12, color: T.ink2 }}>{label}</div>
      <div style={{ fontFamily: serif, fontSize: 22, fontWeight: 400, color }}>
        {value.toLocaleString()}
      </div>
    </div>
  );
}

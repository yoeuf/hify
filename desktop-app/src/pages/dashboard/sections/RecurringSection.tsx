import React, { useEffect, useMemo, useState } from "react";
import { RefreshCw, ShieldCheck, ShieldAlert, ShieldX, AlertCircle } from "lucide-react";
import { api } from "../../../lib/api";
import { T, serif, sans, mono } from "../../../lib/tokens";
import type { ProgramProgress, Employee, RecurringProgram } from "@hify/shared";
import { Section } from "./TrainingSection";

type Mode = "expired" | "soon";

const TODAY = new Date().toISOString().slice(0, 10);
const IN_6M = new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export function RecurringSection() {
  const [programs, setPrograms] = useState<RecurringProgram[]>([]);
  const [progress, setProgress] = useState<ProgramProgress[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [mode, setMode] = useState<Mode>("expired");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.recurringPrograms.list(),
      api.programProgress.list(),
      api.employees.list(),
    ]).then(([progs, prog, emps]) => {
      setPrograms(progs);
      setProgress(prog);
      setEmployees(emps);
    }).finally(() => setLoading(false));
  }, []);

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
          {m === "expired" ? "Expirés" : "< 6 mois"}
        </button>
      ))}
    </div>
  );

  return (
    <Section icon={<RefreshCw size={18} />} title="Programmes ATE" subtitle="Suivi des habilitations récurrentes" action={toggle}>
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {[80, 50, 70].map((w, i) => <div key={i} style={{ height: 20, borderRadius: 8, width: `${w}%`, background: "rgba(0,0,0,0.06)" }} />)}
        </div>
      ) : (
        <div style={{ display: "flex", gap: 24 }}>
          {/* Left: stats */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 200 }}>
            <StatRow icon={<RefreshCw size={14} />} color="#3b82f6" label="Programmes ATE" value={atePrograms.length} />
            <StatRow icon={<ShieldCheck size={14} />} color="#22c55e" label="Habilitations valides" value={valid.length} />
            <StatRow icon={<AlertCircle size={14} />} color="#f59e0b" label="Expirent < 6 mois" value={expiringSoon.length} />
            <StatRow icon={<ShieldX size={14} />} color="#ef4444" label="Habilitations expirées" value={expired.length} />
          </div>

          {/* Right: list */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: 10, fontFamily: mono, fontWeight: 700, textTransform: "uppercase",
              letterSpacing: "0.14em", color: T.muted, marginBottom: 10,
            }}>
              {mode === "expired" ? `${expired.length} expirés` : `${expiringSoon.length} expirent bientôt`}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 280, overflowY: "auto" }}>
              {listItems.slice(0, 60).map((item, i) => {
                const emp = empMap.get(item.employee_id);
                const prog = progMap.get(item.program_id);
                const isExpired = mode === "expired";
                return (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "7px 12px", borderRadius: 10,
                    background: isExpired ? "rgba(239,68,68,0.04)" : "rgba(245,158,11,0.04)",
                    border: `1px solid ${isExpired ? "rgba(239,68,68,0.1)" : "rgba(245,158,11,0.1)"}`,
                    gap: 12,
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                      <div style={{ width: 6, height: 6, borderRadius: "50%", background: isExpired ? "#ef4444" : "#f59e0b", flexShrink: 0 }} />
                      <span style={{ fontFamily: sans, fontSize: 12, fontWeight: 500, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {emp?.name ?? `Emp. #${item.employee_id}`}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                      <span style={{ fontFamily: sans, fontSize: 11, color: T.muted, maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {prog?.name ?? "—"}
                      </span>
                      <span style={{
                        fontFamily: mono, fontSize: 10, fontWeight: 700,
                        color: isExpired ? "#ef4444" : "#f59e0b",
                        padding: "2px 7px", borderRadius: 6,
                        background: isExpired ? "rgba(239,68,68,0.1)" : "rgba(245,158,11,0.1)",
                      }}>
                        {item.expiry_date}
                      </span>
                    </div>
                  </div>
                );
              })}
              {listItems.length === 0 && (
                <div style={{ textAlign: "center", padding: 32, color: T.muted, fontFamily: sans, fontSize: 13 }}>
                  <ShieldCheck size={32} style={{ margin: "0 auto 8px", color: "#22c55e", display: "block" }} />
                  Aucun élément dans cette catégorie
                </div>
              )}
              {listItems.length > 60 && (
                <div style={{ textAlign: "center", padding: "8px 0", fontFamily: sans, fontSize: 11, color: T.muted }}>
                  … et {listItems.length - 60} autres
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

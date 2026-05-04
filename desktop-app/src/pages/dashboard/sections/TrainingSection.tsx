import React from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CheckCircle2, Clock, AlertTriangle, XCircle, Zap } from "lucide-react";
import { api } from "../../../lib/api";
import { T, serif, sans, mono } from "../../../lib/tokens";
import { useTranslation } from "l_i18n";

const STALE = 5 * 60 * 1000;

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending:   <Clock size={12} />,
  approved:  <CheckCircle2 size={12} />,
  completed: <CheckCircle2 size={12} />,
  urgent:    <Zap size={12} />,
  rejected:  <XCircle size={12} />,
  cancelled: <AlertTriangle size={12} />,
};

const STATUS_COLORS: Record<string, string> = {
  pending:   "var(--color-warn)",
  approved:  "#3b82f6",
  completed: "var(--color-ok)",
  urgent:    "var(--danger)",
  rejected:  "#6b7280",
  cancelled: "#6b7280",
};

export function TrainingSection({ yearId }: { yearId: number }) {
  const { t } = useTranslation();

  const { data: all = [], isLoading: loading } = useQuery({
    queryKey: ["training-assignments"],
    queryFn: api.trainingAssignments.list,
    staleTime: STALE,
  });
  const assignments = all.filter((a) => a.year_id === yearId);

  const total = assignments.length;
  const completed = assignments.filter((a) => a.status === "completed").length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const uniqueTrainings = new Set(assignments.map((a) => a.training_id)).size;

  const byCounts = Object.entries(
    assignments.reduce<Record<string, number>>((acc, a) => {
      acc[a.status] = (acc[a.status] || 0) + 1;
      return acc;
    }, {})
  ).sort(([, a], [, b]) => b - a);

  const statusLabelKey: Record<string, string> = {
    pending: "dashboard.statusPending",
    approved: "dashboard.statusApproved",
    completed: "dashboard.statusCompleted",
    urgent: "dashboard.statusUrgent",
    rejected: "dashboard.statusRejected",
    cancelled: "dashboard.statusCancelled",
  };

  return (
    <Section icon={<BookOpen size={18} />} title={t("dashboard.trainingTitle")} subtitle={t("dashboard.trainingSubtitle")}>
      {loading ? <Skeleton /> : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 28 }}>
            <BigStat label={t("dashboard.trainingAssigned")} value={total} />
            <BigStat label={t("dashboard.trainingCompleted")} value={completed} accent />
            <BigStat label={t("dashboard.trainingUnique")} value={uniqueTrainings} />
          </div>

          {/* Progress bar */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontFamily: sans, fontSize: 12, fontWeight: 600, color: T.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                {t("dashboard.trainingRate")}
              </span>
              <span style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: pct > 0 ? "var(--color-ok)" : T.muted }}>
                {pct}%
              </span>
            </div>
            <div style={{ height: 8, borderRadius: 99, background: "var(--border)", overflow: "hidden" }}>
              <div style={{
                height: "100%", borderRadius: 99,
                width: `${pct}%`,
                background: pct >= 80 ? "var(--color-ok)" : pct >= 40 ? "var(--color-warn)" : T.primary,
                transition: "width 800ms cubic-bezier(0.23,1,0.32,1)",
                boxShadow: pct > 0 ? "0 0 12px var(--primary-glow)" : "none",
              }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
              <span style={{ fontFamily: sans, fontSize: 11, color: T.muted }}>{completed} {t("dashboard.trainingDone")}</span>
              <span style={{ fontFamily: sans, fontSize: 11, color: T.muted }}>{total} {t("dashboard.trainingPlanned")}</span>
            </div>
          </div>

          {/* Status chips */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {byCounts.map(([status, count]) => {
              const color = STATUS_COLORS[status] ?? T.muted;
              const icon  = STATUS_ICONS[status] ?? null;
              const label = statusLabelKey[status] ? t(statusLabelKey[status]) : status;
              return (
                <div key={status} style={{
                  display: "flex", alignItems: "center", gap: 6,
                  padding: "5px 12px", borderRadius: 99,
                  background: `${color}14`, border: `1px solid ${color}30`,
                  fontFamily: sans, fontSize: 12, fontWeight: 600, color,
                }}>
                  {icon}
                  {count} {label}
                </div>
              );
            })}
          </div>
        </>
      )}
    </Section>
  );
}

function BigStat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div style={{ padding: "16px 20px", borderRadius: 14, background: accent ? `${T.primary}08` : "rgba(0,0,0,0.03)", border: `1px solid ${accent ? `${T.primary}20` : T.border}` }}>
      <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: accent ? T.primary : T.muted, marginBottom: 6 }}>
        {label}
      </div>
      <div style={{ fontFamily: serif, fontSize: 42, fontWeight: 400, color: accent ? T.primary : T.ink, lineHeight: 1 }}>
        {value}
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {[80, 40, 60].map((w, i) => (
        <div key={i} style={{ height: 20, borderRadius: 8, width: `${w}%`, background: "var(--border)", animation: "pulse 1.5s ease-in-out infinite" }} />
      ))}
    </div>
  );
}

export function Section({ icon, title, subtitle, children, action }: {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div style={{
      background: "#fff",
      border: `1px solid ${T.border}`,
      borderRadius: 20,
      overflow: "hidden",
    }}>
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "20px 28px",
        borderBottom: `1px solid ${T.border}`,
        background: "rgba(0,0,0,0.015)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: `${T.primary}10`,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: T.primary,
          }}>
            {icon}
          </div>
          <div>
            <div style={{ fontFamily: serif, fontSize: 20, fontWeight: 400, color: T.ink }}>{title}</div>
            {subtitle && <div style={{ fontFamily: sans, fontSize: 12, color: T.muted, marginTop: 1 }}>{subtitle}</div>}
          </div>
        </div>
        {action}
      </div>
      <div style={{ padding: "24px 28px" }}>
        {children}
      </div>
    </div>
  );
}

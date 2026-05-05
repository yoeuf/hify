import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CheckCircle2, Clock, AlertTriangle, Zap } from "lucide-react";
import { api } from "../../../lib/api";
import { T, serif, sans, mono } from "../../../lib/tokens";
import { useTranslation } from "l_i18n";

const STALE = 5 * 60 * 1000;

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending:   <Clock size={12} />,
  urgent:    <Zap size={12} />,
  on_going:  <CheckCircle2 size={12} />,
  completed: <CheckCircle2 size={12} />,
  cancelled: <AlertTriangle size={12} />,
};

const STATUS_COLORS: Record<string, string> = {
  pending:   "var(--color-warn)",
  urgent:    "var(--danger)",
  on_going:  "#3b82f6",
  completed: "var(--color-ok)",
  cancelled: "#6b7280",
};

export function TrainingSection({ yearId }: { yearId: number }) {
  const { t } = useTranslation();

  const { data: all = [], isLoading: loading } = useQuery({
    queryKey: ["training-assignments"],
    queryFn: api.trainingAssignments.list,
    staleTime: STALE,
  });
  const { data: trainings = [] } = useQuery({
    queryKey: ["trainings"],
    queryFn: api.trainings.list,
    staleTime: STALE,
  });
  const { data: departments = [] } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
    staleTime: STALE,
  });

  const assignments = all.filter((a) => a.year_id === yearId);
  const trainingMap = useMemo(() => new Map(trainings.map(tr => [tr.id!, tr])), [trainings]);
  const deptMap     = useMemo(() => new Map(departments.map(d => [d.id!, d])), [departments]);

  const total          = assignments.length;
  const completed      = assignments.filter((a) => a.status === "completed").length;
  const pct            = total > 0 ? Math.round((completed / total) * 100) : 0;
  const uniqueTrainings = new Set(assignments.map((a) => a.training_id)).size;

  const byCounts = Object.entries(
    assignments.reduce<Record<string, number>>((acc, a) => {
      acc[a.status] = (acc[a.status] || 0) + 1;
      return acc;
    }, {})
  ).sort(([, a], [, b]) => b - a);

  const activeAssignments = useMemo(
    () => assignments.filter(a => a.status === "pending" || a.status === "on_going"),
    [assignments]
  );

  const statusLabelKey: Record<string, string> = {
    pending:   "dashboard.statusPending",
    urgent:    "dashboard.statusUrgent",
    on_going:  "dashboard.statusOnGoing",
    completed: "dashboard.statusCompleted",
    cancelled: "dashboard.statusCancelled",
  };

  return (
    <Section icon={<BookOpen size={18} />} title={t("dashboard.trainingTitle")} subtitle={t("dashboard.trainingSubtitle")}>
      {loading ? <Skeleton /> : (
        <div style={{ display: "flex", gap: 28 }}>

          {/* ── Left: stats + circle + chips ─────────────────── */}
          <div style={{ flex: "0 0 290px", display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              <CompactStat label={t("dashboard.trainingAssigned")} value={total} />
              <CompactStat label={t("dashboard.trainingCompleted")} value={completed} accent />
              <CompactStat label={t("dashboard.trainingUnique")} value={uniqueTrainings} />
            </div>

            <div style={{ display: "flex", justifyContent: "center" }}>
              <CircleProgress pct={pct} label={t("dashboard.trainingRate")} />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {byCounts.map(([status, count]) => {
                const color = STATUS_COLORS[status] ?? T.muted;
                const icon  = STATUS_ICONS[status] ?? null;
                const label = statusLabelKey[status] ? t(statusLabelKey[status]) : status;
                return (
                  <div key={status} style={{
                    display: "flex", alignItems: "center", gap: 5,
                    padding: "4px 10px", borderRadius: 99,
                    background: `${color}14`, border: `1px solid ${color}30`,
                    fontFamily: sans, fontSize: 11, fontWeight: 600, color,
                  }}>
                    {icon}
                    {count} {label}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Divider ───────────────────────────────────────── */}
          <div style={{ width: 1, background: T.border, flexShrink: 0 }} />

          {/* ── Right: pending / on_going list ────────────────── */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <span style={{ fontFamily: sans, fontSize: 10, fontWeight: 700, color: T.muted, textTransform: "uppercase", letterSpacing: "0.12em" }}>
                {t("dashboard.trainingNotifications")}
              </span>
              <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: T.muted }}>
                {activeAssignments.length}
              </span>
            </div>

            {activeAssignments.length === 0 ? (
              <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.35 }}>
                <span style={{ fontFamily: sans, fontSize: 12, color: T.muted }}>—</span>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 1, overflowY: "auto", maxHeight: 220 }}>
                {activeAssignments.map(a => {
                  const training = trainingMap.get(a.training_id);
                  const dept     = deptMap.get(a.department_id);
                  if (!training) return null;
                  const color = STATUS_COLORS[a.status] ?? T.muted;
                  return (
                    <div key={a.id} style={{
                      display: "flex", alignItems: "center", gap: 9,
                      padding: "5px 8px", borderRadius: 7,
                      background: "rgba(0,0,0,0.018)",
                    }}>
                      <div style={{ width: 6, height: 6, borderRadius: "50%", background: color, flexShrink: 0 }} />
                      <span style={{
                        fontFamily: sans, fontSize: 12, fontWeight: 600, color: T.ink,
                        flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        {training.title}
                      </span>
                      {dept && (
                        <span style={{
                          fontFamily: sans, fontSize: 11, color: T.muted, flexShrink: 0,
                          maxWidth: 130
                        }}>
                          {dept.name}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}
    </Section>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function CircleProgress({ pct, label }: { pct: number; label: string }) {
  const r    = 46;
  const size = 120;
  const cx   = size / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  const color  = pct >= 80 ? "var(--color-ok)" : pct >= 40 ? "var(--color-warn)" : T.primary;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={cx} cy={cx} r={r} fill="none" stroke="var(--border)" strokeWidth={9} />
          <circle
            cx={cx} cy={cx} r={r} fill="none"
            stroke={color} strokeWidth={9}
            strokeDasharray={circ}
            strokeDashoffset={pct === 0 ? circ : offset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.23,1,0.32,1)" }}
          />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontFamily: mono, fontSize: 22, fontWeight: 800, color, lineHeight: 1 }}>{pct}%</span>
          <span style={{ fontFamily: sans, fontSize: 9, fontWeight: 700, color: T.muted, textTransform: "uppercase", letterSpacing: "0.12em", marginTop: 4 }}>
            done
          </span>
        </div>
      </div>
      <span style={{ fontFamily: sans, fontSize: 10, fontWeight: 600, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>
        {label}
      </span>
    </div>
  );
}

function CompactStat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div style={{
      padding: "10px 12px", borderRadius: 12,
      background: accent ? `${T.primary}08` : "rgba(0,0,0,0.03)",
      border: `1px solid ${accent ? `${T.primary}20` : T.border}`,
    }}>
      <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: accent ? T.primary : T.muted, marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontFamily: serif, fontSize: 30, fontWeight: 400, color: accent ? T.primary : T.ink, lineHeight: 1 }}>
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

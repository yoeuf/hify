import React, { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Building2, GraduationCap, Activity,
  BadgeCheck, ShieldCheck, Calendar, Loader2, CheckCircle2,
  XCircle, AlertCircle,
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import ReturnButton from "../../components/ui/ReturnButton";

const GRADE_CONFIG: Record<string, { color: string; avatarBg: string; border: string }> = {
  cadre:     { color: "#3b82f6", avatarBg: "#dbeafe", border: "#93c5fd" },
  maitrise:  { color: "#10b981", avatarBg: "#d1fae5", border: "#6ee7b7" },
  execution: { color: "#f59e0b", avatarBg: "#fef3c7", border: "#fcd34d" },
};

const OUTCOME_CONFIG = {
  completed: { color: "#22c55e", bg: "#f0fdf4", border: "#bbf7d0", icon: CheckCircle2, label: "Complété" },
  absent:    { color: "#ef4444", bg: "#fef2f2", border: "#fecaca", icon: XCircle,      label: "Absent"   },
  partial:   { color: "#f59e0b", bg: "#fffbeb", border: "#fed7aa", icon: AlertCircle,  label: "Partiel"  },
};

/* ── Sub-components ─────────────────────────────────────────────────── */

const StatCard: React.FC<{
  icon: React.ComponentType<any>;
  label: string;
  value: React.ReactNode;
  accent?: string;
}> = ({ icon: Icon, label, value, accent }) => (
  <div style={{
    background: T.surface, border: `1px solid ${T.border}`,
    borderRadius: 16, padding: "20px 24px",
    display: "flex", flexDirection: "column", gap: 10,
    boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
  }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <Icon size={13} style={{ color: accent || T.muted }} />
      <span style={{
        fontFamily: mono, fontSize: 9, fontWeight: 700,
        textTransform: "uppercase", letterSpacing: "0.16em", color: T.muted,
      }}>{label}</span>
    </div>
    <div style={{ fontFamily: serif, fontSize: 26, lineHeight: 1, color: accent || T.ink }}>
      {value}
    </div>
  </div>
);

const SectionTitle: React.FC<{ icon: React.ComponentType<any>; title: string }> = ({ icon: Icon, title }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
    <Icon size={16} style={{ color: T.primary }} />
    <span style={{ fontFamily: serif, fontSize: 24, fontWeight: 400, color: T.ink }}>{title}</span>
    <div style={{ flex: 1, height: 1, background: T.border, marginLeft: 8 }} />
  </div>
);

/* ── Main page ──────────────────────────────────────────────────────── */

export default function EmployeeProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const employeeId = Number(id);

  const { data: employee, isLoading: loadingEmp, isError } = useQuery({
    queryKey: ["employee", employeeId],
    queryFn: () => api.employees.get(employeeId),
    enabled: !isNaN(employeeId),
  });

  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const { data: histories } = useQuery({
    queryKey: ["trainingHistories"],
    queryFn: api.trainingHistories.list,
  });

  const { data: trainings } = useQuery({
    queryKey: ["trainings"],
    queryFn: api.trainings.list,
  });

  const { data: programProgress } = useQuery({
    queryKey: ["programProgress"],
    queryFn: api.programProgress.list,
  });

  const { data: programs } = useQuery({
    queryKey: ["recurringPrograms"],
    queryFn: api.recurringPrograms.list,
  });

  const empHistories = useMemo(() => {
    if (!histories || !trainings) return [];
    return histories
      .filter(h => h.employee_id === employeeId)
      .map(h => ({ ...h, training: trainings.find(t => t.id === h.assignment_id) }))
      .sort((a, b) => (b.completion_date || "").localeCompare(a.completion_date || ""));
  }, [histories, trainings, employeeId]);

  const empProgress = useMemo(() => {
    if (!programProgress || !programs) return [];
    return programProgress
      .filter(p => p.employee_id === employeeId)
      .map(p => ({ ...p, program: programs.find(pr => pr.id === p.program_id) }));
  }, [programProgress, programs, employeeId]);

  const deptName = useMemo(() => {
    if (!departments || !employee?.department_id) return "Non affecté";
    return departments.find(d => d.id === employee.department_id)?.name || "Inconnu";
  }, [departments, employee]);

  /* ── States ── */

  if (isNaN(employeeId)) {
    return (
      <div style={{ padding: "80px 40px", textAlign: "center" }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, color: T.primary, margin: "0 0 12px" }}>
          Identifiant invalide
        </h2>
        <ReturnButton onClick={() => navigate("/employees")} label="Employees" />
      </div>
    );
  }

  if (loadingEmp) {
    return (
      <div style={{ height: "60vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <Loader2 className="animate-spin" size={28} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.2em", color: T.muted }}>
          Chargement du profil…
        </span>
      </div>
    );
  }

  if (isError || !employee) {
    return (
      <div style={{ padding: "80px 40px", textAlign: "center" }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, color: T.primary, margin: "0 0 12px" }}>
          Agent introuvable
        </h2>
        <ReturnButton onClick={() => navigate("/employees")} label="Employees" />
      </div>
    );
  }

  const gradeCfg = GRADE_CONFIG[employee.grade?.toLowerCase() || ""];
  const gradeColor  = gradeCfg?.color     || T.primary;
  const gradeAvatar = gradeCfg?.avatarBg  || T.border;
  const gradeBorder = gradeCfg?.border    || T.border;

  /* ── Render ── */

  return (
    <div style={{ paddingBottom: 60 }}>

      {/* Back */}
      <div style={{ marginBottom: 28 }}>
        <ReturnButton onClick={() => navigate("/employees")} label="Employees" />
      </div>

      {/* ── Hero card ── */}
      <div style={{
        background: T.surface, border: `1px solid ${T.border}`,
        borderRadius: 24, overflow: "hidden", marginBottom: 20,
        boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
      }}>
        <div style={{ height: 4, background: gradeColor }} />

        <div style={{
          padding: "36px 40px",
          display: "flex", alignItems: "center",
          justifyContent: "space-between", gap: 32,
        }}>
          {/* Left — avatar + identity */}
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <div style={{
              width: 88, height: 88, borderRadius: 24, flexShrink: 0,
              background: gradeAvatar, color: gradeColor,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 34, fontWeight: 800, fontFamily: serif,
              border: `2px solid ${gradeBorder}`,
            }}>
              {employee.name.charAt(0)}
            </div>

            <div>
              {/* Badges row */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <span style={{
                  padding: "3px 10px", borderRadius: 6,
                  background: gradeAvatar, color: gradeColor,
                  border: `1px solid ${gradeBorder}`,
                  fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em",
                  fontFamily: mono,
                }}>
                  {employee.grade}
                </span>

                {employee.ate_status === "active" && (
                  <span style={{
                    padding: "3px 10px", borderRadius: 6,
                    background: "#22c55e15", color: "#22c55e",
                    border: "1px solid #22c55e30",
                    fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em",
                    fontFamily: mono, display: "flex", alignItems: "center", gap: 4,
                  }}>
                    <ShieldCheck size={10} /> ATE
                  </span>
                )}

                <span style={{
                  padding: "3px 10px", borderRadius: 6,
                  background: employee.is_active ? "#f0fdf4" : "#f9fafb",
                  color: employee.is_active ? "#22c55e" : T.muted,
                  border: `1px solid ${employee.is_active ? "#bbf7d0" : T.border}`,
                  fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em",
                  fontFamily: mono,
                }}>
                  {employee.is_active ? "Actif" : "Inactif"}
                </span>
              </div>

              {/* Name */}
              <h1 style={{
                fontFamily: serif, fontSize: 52, fontWeight: 400,
                margin: "0 0 6px", lineHeight: 0.95, color: T.ink,
              }}>
                {employee.name}
              </h1>

              {/* Specialty */}
              <div style={{ fontSize: 15, color: T.muted, fontFamily: sans }}>
                {employee.speciality || "Agent Air Algérie"}
              </div>
            </div>
          </div>

          {/* Right — ref */}
          <div style={{
            fontFamily: mono, fontSize: 11, color: T.muted,
            letterSpacing: "0.2em", textTransform: "uppercase",
            padding: "8px 16px", background: T.bg || "rgba(0,0,0,0.02)",
            borderRadius: 8, border: `1px solid ${T.border}`,
            flexShrink: 0,
          }}>
            REF-{String(employee.id).padStart(4, "0")}
          </div>
        </div>
      </div>

      {/* ── Stats row ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 32 }}>
        <StatCard 
          icon={Building2} 
          label="Direction / Département" 
          value={employee.sub_department ? `${deptName} · ${employee.sub_department}` : deptName} 
        />
        <StatCard
          icon={Calendar} label="Entrée en service"
          value={employee.start_date
            ? new Date(employee.start_date).toLocaleDateString("fr-DZ", { year: "numeric", month: "short", day: "numeric" })
            : "N/A"}
        />
        <StatCard icon={GraduationCap} label="Stages effectués" value={empHistories.length} accent={T.primary} />
        <StatCard
          icon={BadgeCheck} label="Certification ATE"
          value={employee.ate_status === "active" ? "Opérationnel" : employee.ate_status === "inactive" ? "Expiré" : "Non certifié"}
          accent={employee.ate_status === "active" ? "#22c55e" : T.muted}
        />
      </div>

      {/* ── Content grid ── */}
      <div style={{ display: "grid", gridTemplateColumns: employee.ate_status !== "none" ? "1.6fr 1fr" : "1fr", gap: 28 }}>

        {/* Training history */}
        <div>
          <SectionTitle icon={GraduationCap} title="Historique de Formation" />

          {empHistories.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {empHistories.map((h, i) => {
                const oc = OUTCOME_CONFIG[h.outcome as keyof typeof OUTCOME_CONFIG] || OUTCOME_CONFIG.partial;
                const OutcomeIcon = oc.icon;
                return (
                  <div key={i} style={{
                    background: T.surface, border: `1px solid ${T.border}`,
                    borderRadius: 14, padding: "16px 20px",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.02)",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                        background: oc.bg, color: oc.color,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        border: `1px solid ${oc.border}`,
                      }}>
                        <OutcomeIcon size={18} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: T.ink }}>
                          {h.training?.title || `Stage · ID-${h.assignment_id}`}
                        </div>
                        <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>
                          {h.completion_date
                            ? new Date(h.completion_date).toLocaleDateString("fr-DZ", { year: "numeric", month: "long", day: "numeric" })
                            : "Date non renseignée"}
                        </div>
                      </div>
                    </div>
                    <span style={{
                      padding: "3px 10px", borderRadius: 6,
                      background: oc.bg, color: oc.color, border: `1px solid ${oc.border}`,
                      fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em",
                      fontFamily: mono,
                    }}>
                      {oc.label}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{
              padding: "48px 20px", textAlign: "center",
              border: `1px dashed ${T.border}`, borderRadius: 14,
            }}>
              <GraduationCap size={32} style={{ color: T.muted, opacity: 0.3, margin: "0 auto 12px" }} />
              <p style={{ fontFamily: serif, fontSize: 18, color: T.muted, margin: 0 }}>
                Aucun stage enregistré
              </p>
            </div>
          )}
        </div>

        {/* ATE Panel — only shown for ATE-certified agents */}
        {employee.ate_status !== "none" && <div>
          <SectionTitle icon={Activity} title="Suivi ATE" />

          <div style={{
            background: T.ink, borderRadius: 20, padding: "28px 28px 32px",
            color: "white", boxShadow: "0 12px 32px rgba(0,0,0,0.1)",
          }}>
            {employee.ate_status === "active" ? (
              <>
                <div style={{ marginBottom: 28 }}>
                  <div style={{
                    fontFamily: mono, fontSize: 9, color: "rgba(255,255,255,0.35)",
                    textTransform: "uppercase", letterSpacing: "0.2em", marginBottom: 10,
                  }}>
                    Certification Actuelle
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{
                      width: 8, height: 8, borderRadius: "50%", background: "#22c55e",
                      boxShadow: "0 0 10px #22c55e",
                    }} />
                    <span style={{ fontFamily: serif, fontSize: 22 }}>ATE Opérationnel</span>
                  </div>
                </div>

                {empProgress.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
                    {empProgress.map((p, i) => {
                      const pct = Math.min(100, Math.round((p.hours_count / (p.program?.hours || 1)) * 100));
                      return (
                        <div key={i}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.9)" }}>
                              {p.program?.name || "Module ATE"}
                            </span>
                            <span style={{ fontFamily: mono, fontSize: 11, color: "#22c55e" }}>
                              {p.hours_count} / {p.program?.hours || 0} H
                            </span>
                          </div>
                          <div style={{ height: 5, background: "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden" }}>
                            <div style={{
                              width: `${pct}%`, height: "100%",
                              background: pct >= 100 ? "#22c55e" : "var(--primary, #d31e28)",
                              borderRadius: 99, transition: "width 1s ease-out",
                            }} />
                          </div>
                          {p.expiry_date && (
                            <div style={{ fontFamily: mono, fontSize: 8, color: "rgba(255,255,255,0.28)", marginTop: 6, textTransform: "uppercase" }}>
                              Expire le {new Date(p.expiry_date).toLocaleDateString("fr-DZ")}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ fontFamily: serif, fontSize: 16, opacity: 0.5, fontStyle: "italic", margin: 0 }}>
                    Aucun programme associé
                  </p>
                )}
              </>
            ) : (
              <div style={{ textAlign: "center", padding: "24px 0" }}>
                <ShieldCheck size={36} style={{ color: "rgba(255,255,255,0.15)", margin: "0 auto 14px" }} />
                <p style={{ fontFamily: serif, fontSize: 18, opacity: 0.5, fontStyle: "italic", margin: 0 }}>
                  {employee.ate_status === "inactive"
                    ? "Certification ATE expirée"
                    : "Agent non certifié ATE"}
                </p>
              </div>
            )}
          </div>
        </div>}

        {/* Personnel 360 - Additional Info */}
        <div style={{ marginTop: employee.ate_status !== "none" ? 0 : 28 }}>
          <SectionTitle icon={GraduationCap} title="Informations Complémentaires" />
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 16,
          }}>
            <StatCard 
              icon={Calendar} 
              label="Date de Naissance" 
              value={employee.metadata?.birth_date 
                ? new Date(employee.metadata.birth_date).toLocaleDateString("fr-DZ", { year: "numeric", month: "long", day: "numeric" })
                : "—"} 
            />
            <StatCard 
              icon={GraduationCap} 
              label="Diplôme" 
              value={employee.metadata?.diploma || "—"} 
            />
            {employee.metadata?.job_title && (
              <div style={{ gridColumn: "span 2" }}>
                <StatCard 
                  icon={BadgeCheck} 
                  label="Poste de Travail" 
                  value={employee.metadata.job_title} 
                />
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}



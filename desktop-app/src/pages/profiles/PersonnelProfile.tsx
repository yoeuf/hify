import React, { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { 
  ArrowLeft, Building2, GraduationCap, 
  Activity, BadgeCheck, Clock, User
} from "lucide-react";
import { api } from "../../lib/api";
import { Button } from "@hify/ui";

/* ── Aurora Design Tokens ────────────────────────────────────────────── */
const ACCENT = "#E4241C";
const INK = "#18160f";
const PAPER = "#f4f1ec";
const MUTED = "rgba(20,18,16,0.55)";
const RULE = "rgba(20,18,16,0.08)";

const T = {
  bg: "#f7f5f0",
  surface: "var(--surface)",
  elevated: "var(--elevated)",
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  muted2: "var(--text-muted2)",
  border: "var(--border)",
  borderStrong: "var(--border-strong)",
  primary: "var(--primary)",
  primarySoft: "var(--primary-soft)",
  ok: "var(--color-ok)",
  okSoft: "var(--color-ok-soft)",
  warn: "var(--color-warn)",
  warnSoft: "var(--color-warn-soft)",
};

const serif = `'Instrument Serif', 'Iowan Old Style', Georgia, serif`;
const sans = `'Inter', -apple-system, sans-serif`;
const mono = `'JetBrains Mono', ui-monospace, monospace`;

/* ── Sub-components ────────────────────────────────────────────────────── */

const InfoCard = ({ label, value, icon: Icon, color = INK }: any) => (
  <div style={{ 
    background: T.surface, 
    padding: '20px', 
    borderRadius: 16, 
    border: `1px solid ${T.border}`,
    display: 'flex',
    flexDirection: 'column',
    gap: 12
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ 
        width: 28, height: 28, borderRadius: 8, background: 'rgba(0,0,0,0.03)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.muted
      }}>
        <Icon size={14} />
      </div>
      <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.14em', color: T.muted }}>
        {label}
      </span>
    </div>
    <div style={{ fontFamily: serif, fontSize: 24, color, lineHeight: 1 }}>
      {value}
    </div>
  </div>
);

const SectionHeader = ({ title, icon: Icon }: any) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
    <div style={{ color: ACCENT }}>
      <Icon size={20} strokeWidth={2.5} />
    </div>
    <h2 style={{ fontFamily: serif, fontSize: 32, fontWeight: 400, margin: 0, fontStyle: 'italic' }}>
      {title}
    </h2>
    <div style={{ flex: 1, height: 1, background: RULE, marginLeft: 12 }} />
  </div>
);

/* ── Main View ────────────────────────────────────────────────────────── */

const PersonnelProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const employeeId = Number(id);

  // Fetch parallel data
  const { 
    data: employee, 
    isLoading: loadingEmployee, 
    isError: errorEmployee,
    error: employeeError,
    refetch: refetchEmployee
  } = useQuery({
    queryKey: ["employee", employeeId],
    queryFn: () => api.employees.get(employeeId),
    enabled: !isNaN(employeeId),
  });

  const { data: departments, isLoading: loadingDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const { data: histories, isLoading: loadingHistories } = useQuery({
    queryKey: ["trainingHistories"],
    queryFn: api.trainingHistories.list,
  });

  const { data: trainings, isLoading: loadingTrainings } = useQuery({
    queryKey: ["trainings"],
    queryFn: api.trainings.list,
  });

  const { data: programProgress, isLoading: loadingProgress } = useQuery({
    queryKey: ["programProgress"],
    queryFn: api.programProgress.list,
  });

  const { data: programs, isLoading: loadingPrograms } = useQuery({
    queryKey: ["recurringPrograms"],
    queryFn: api.recurringPrograms.list,
  });

  const isLoading = loadingEmployee || loadingDepts || loadingHistories || loadingTrainings || loadingProgress || loadingPrograms;

  const employeeHistories = useMemo(() => {
    if (!histories || !trainings) return [];
    return histories.filter(h => h.employee_id === employeeId).map(h => ({
      ...h,
      training: trainings.find(t => t.id === h.assignment_id)
    }));
  }, [histories, trainings, employeeId]);

  const employeeProgress = useMemo(() => {
    if (!programProgress || !programs) return [];
    return programProgress.filter(p => p.employee_id === employeeId).map(p => ({
      ...p,
      program: programs.find(pr => pr.id === p.program_id)
    }));
  }, [programProgress, programs, employeeId]);

  if (isNaN(employeeId)) {
    return (
      <div style={{ padding: '100px', textAlign: 'center', background: PAPER, minHeight: '100vh' }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, fontStyle: 'italic', color: ACCENT }}>ID Invalide</h2>
        <p style={{ color: MUTED, marginTop: 12 }}>L'identifiant de l'agent est manquant ou incorrect.</p>
        <Button variant="secondary" onClick={() => navigate('/personnel')} style={{ marginTop: 24 }}>Retour à la liste</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div style={{ padding: '100px', textAlign: 'center', background: PAPER, minHeight: '100vh' }}>
        <div className="loading-spinner"></div>
        <p style={{ fontFamily: mono, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.2em', color: T.muted }}>
          Chargement du profil agent...
        </p>
      </div>
    );
  }

  if (errorEmployee || !employee) {
    return (
      <div style={{ padding: '100px', textAlign: 'center', background: PAPER, minHeight: '100vh' }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, fontStyle: 'italic', color: ACCENT }}>Erreur de chargement</h2>
        <p style={{ color: MUTED, marginTop: 12 }}>
          {employeeError instanceof Error ? employeeError.message : "Agent introuvable ou problème de connexion au serveur."}
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 24 }}>
          <Button variant="secondary" onClick={() => navigate('/personnel')}>Retour à la liste</Button>
          <Button variant="primary" onClick={() => refetchEmployee()}>Réessayer</Button>
        </div>
      </div>
    );
  }

  const deptName = departments?.find(d => d.id === employee.department_id)?.name || "Non affecté";

  return (
    <div style={{ background: PAPER, minHeight: "100vh", fontFamily: sans, color: INK, padding: "0 0 100px" }}>
      
      {/* ── Navigation Strip ── */}
      <nav style={{ padding: '24px 48px', borderBottom: `1px solid ${RULE}`, display: 'flex', alignItems: 'center', gap: 20 }}>
        <Button variant="ghost" size="sm" onClick={() => navigate('/personnel')} leftIcon={<ArrowLeft size={14} />}>
          Retour
        </Button>
        <div style={{ width: 1, height: 20, background: RULE }} />
        <div style={{ fontFamily: mono, fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: T.muted }}>
          Profil de l'agent · REF-{String(employee.id).padStart(4, '0')}
        </div>
      </nav>

      {/* ── Hero Header ── */}
      <header style={{ padding: '60px 48px 40px', borderBottom: `1px solid ${RULE}` }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
            <div style={{ 
              width: 120, height: 120, borderRadius: 32, background: 'white', border: `1px solid ${T.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.primary,
              boxShadow: '0 12px 24px rgba(0,0,0,0.04)'
            }}>
              <User size={60} strokeWidth={1.5} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <span style={{ 
                  padding: '4px 12px', background: 'white', border: `1px solid ${RULE}`, borderRadius: 99,
                  fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: T.primary
                }}>
                  Grade · {employee.grade}
                </span>
                {employee.ate_status === 'active' && (
                  <span style={{ 
                    padding: '4px 12px', background: `${ACCENT}15`, border: `1px solid ${ACCENT}25`, borderRadius: 99,
                    fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: 'uppercase', color: ACCENT
                  }}>
                    Agent Technique d'Exploitation
                  </span>
                )}
              </div>
              <h1 style={{ fontFamily: serif, fontSize: 72, lineHeight: 0.9, margin: 0, fontWeight: 400 }}>
                {employee.name}
              </h1>
              <div style={{ fontFamily: serif, fontSize: 24, fontStyle: 'italic', color: T.muted, marginTop: 12 }}>
                {employee.speciality || "Agent Air Algérie"}
              </div>
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: 12 }}>
            <Button variant="secondary" size="md">Modifier</Button>
            <Button variant="primary" size="md">Affecter Stage</Button>
          </div>
        </div>
      </header>

      {/* ── Quick Stats Grid ── */}
      <div style={{ 
        display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, 
        padding: '40px 48px', marginBottom: 40 
      }}>
        <InfoCard label="Unité / Direction" value={deptName} icon={Building2} />
        <InfoCard label="Ancienneté" value={employee.start_date ? new Date(employee.start_date).toLocaleDateString() : "N/A"} icon={Clock} />
        <InfoCard label="Stages Effectués" value={employeeHistories.length} icon={GraduationCap} color={T.primary} />
        <InfoCard label="Statut" value={employee.is_active ? "Actif" : "Inactif"} icon={BadgeCheck} color={employee.is_active ? T.ok : T.warn} />
      </div>

      {/* ── Details Sections ── */}
      <div style={{ padding: '0 48px', display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 60 }}>
        
        {/* Left Col: Training History */}
        <div>
          <SectionHeader title="Historique de Formation" icon={GraduationCap} />
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {employeeHistories.length > 0 ? employeeHistories.map((h, i) => (
              <div key={i} style={{ 
                background: 'white', padding: '24px', borderRadius: 20, border: `1px solid ${T.border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                transition: 'all 200ms ease'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: T.primarySoft, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.primary }}>
                    <BadgeCheck size={20} />
                  </div>
                  <div>
                    <h4 style={{ fontFamily: serif, fontSize: 20, margin: 0, fontWeight: 400 }}>Stage Technique · ID-{h.assignment_id}</h4>
                    <div style={{ fontFamily: mono, fontSize: 9, textTransform: 'uppercase', color: T.muted, marginTop: 4 }}>
                      Complété le {h.completion_date ? new Date(h.completion_date).toLocaleDateString() : 'N/A'}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ 
                    padding: '4px 10px', borderRadius: 8, background: h.outcome === 'completed' ? T.okSoft : T.warnSoft,
                    color: h.outcome === 'completed' ? T.ok : T.warn, fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: 'uppercase'
                  }}>
                    {h.outcome}
                  </div>
                </div>
              </div>
            )) : (
              <div style={{ padding: '40px', textAlign: 'center', border: `1px dashed ${T.borderStrong}`, borderRadius: 20 }}>
                <p style={{ fontFamily: serif, fontSize: 20, color: T.muted, fontStyle: 'italic' }}>Aucun stage enregistré</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Col: ATE Status & Progress */}
        <div>
          <SectionHeader title="Suivi ATE" icon={Activity} />
          
          <div style={{ background: INK, borderRadius: 24, padding: '32px', color: 'white', boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}>
            {employee.ate_status !== 'none' ? (
              <>
                <div style={{ marginBottom: 30 }}>
                  <div style={{ fontFamily: mono, fontSize: 9, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: 8 }}>
                    Certification Actuelle
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: ACCENT, boxShadow: `0 0 12px ${ACCENT}` }} />
                    <span style={{ fontFamily: serif, fontSize: 28, fontStyle: 'italic' }}>ATE Opérationnel</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  {employeeProgress.map((p, i) => (
                    <div key={i}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                        <span style={{ fontFamily: sans, fontSize: 12, fontWeight: 600 }}>{p.program?.name || "Module ATE"}</span>
                        <span style={{ fontFamily: mono, fontSize: 11, color: ACCENT }}>{p.hours_count} / {p.program?.hours || 0} H</span>
                      </div>
                      <div style={{ height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ 
                          width: `${(p.hours_count / (p.program?.hours || 1)) * 100}%`, 
                          height: '100%', background: ACCENT, borderRadius: 99,
                          transition: 'width 1s ease-out'
                        }} />
                      </div>
                      {p.expiry_date && (
                        <div style={{ fontFamily: mono, fontSize: 8, color: 'rgba(255,255,255,0.3)', marginTop: 8, textTransform: 'uppercase' }}>
                          Expire le {new Date(p.expiry_date).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <p style={{ fontFamily: serif, fontSize: 20, fontStyle: 'italic', opacity: 0.6 }}>Cet agent n'est pas certifié ATE</p>
                <Button variant="ghost" style={{ color: 'white', marginTop: 12 }}>Initier Certification</Button>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default PersonnelProfile;

import React, { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { 
  ArrowLeft, Building2, Users, GraduationCap, 
  Target, Info, ArrowUpRight, Clock, MapPin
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

const StatCard = ({ label, value, icon: Icon, color = INK }: any) => (
  <div style={{ 
    background: T.surface, 
    padding: '24px', 
    borderRadius: 20, 
    border: `1px solid ${T.border}`,
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ 
        width: 32, height: 32, borderRadius: 10, background: 'rgba(0,0,0,0.03)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.muted
      }}>
        <Icon size={16} />
      </div>
      <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.14em', color: T.muted }}>
        {label}
      </span>
    </div>
    <div style={{ fontFamily: mono, fontSize: 28, fontWeight: 700, color, lineHeight: 1 }}>
      {value}
    </div>
  </div>
);

const SectionHeader = ({ title, icon: Icon, count }: any) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, marginTop: 40 }}>
    <div style={{ color: ACCENT }}>
      <Icon size={22} strokeWidth={2.5} />
    </div>
    <h2 style={{ fontFamily: serif, fontSize: 32, fontWeight: 400, margin: 0, fontStyle: 'italic' }}>
      {title}
    </h2>
    {count !== undefined && (
      <span style={{ 
        fontFamily: mono, fontSize: 12, fontWeight: 700, background: 'white', 
        padding: '2px 8px', borderRadius: 6, border: `1px solid ${RULE}` 
      }}>
        {count}
      </span>
    )}
    <div style={{ flex: 1, height: 1, background: RULE, marginLeft: 12 }} />
  </div>
);

/* ── Main View ────────────────────────────────────────────────────────── */

const DepartmentProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const departmentId = Number(id);

  // Parallel data fetching
  const { 
    data: department, 
    isLoading: loadingDept, 
    isError: errorDept,
    error: deptError,
    refetch: refetchDept
  } = useQuery({
    queryKey: ["department", departmentId],
    queryFn: () => api.departments.get(departmentId),
    enabled: !isNaN(departmentId),
  });

  const { data: employees, isLoading: loadingEmployees } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const { data: assignments, isLoading: loadingAssignments } = useQuery({
    queryKey: ["trainingAssignments"],
    queryFn: api.trainingAssignments.list,
  });

  const { data: trainings, isLoading: loadingTrainings } = useQuery({
    queryKey: ["trainings"],
    queryFn: api.trainings.list,
  });

  const deptEmployees = useMemo(() => 
    (employees || []).filter(e => e.department_id === departmentId),
  [employees, departmentId]);

  const deptAssignments = useMemo(() => 
    (assignments || []).filter(a => a.department_id === departmentId).map(a => ({
      ...a,
      training: trainings?.find(t => t.id === a.training_id)
    })),
  [assignments, trainings, departmentId]);

  if (isNaN(departmentId)) {
    return (
      <div style={{ padding: '100px', textAlign: 'center', background: PAPER, minHeight: '100vh' }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, fontStyle: 'italic', color: ACCENT }}>ID Invalide</h2>
        <p style={{ color: MUTED, marginTop: 12 }}>L'identifiant de l'unité est manquant ou incorrect.</p>
        <Button variant="secondary" onClick={() => navigate('/departments')} style={{ marginTop: 24 }}>Retour à la liste</Button>
      </div>
    );
  }

  if (loadingDept || loadingEmployees || loadingAssignments || loadingTrainings) {
    return (
      <div style={{ padding: '100px', textAlign: 'center', background: PAPER, minHeight: '100vh' }}>
        <div className="loading-spinner"></div>
        <p style={{ fontFamily: mono, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.2em', color: T.muted }}>
          Chargement de l'unité...
        </p>
      </div>
    );
  }

  if (errorDept || !department) {
    return (
      <div style={{ padding: '100px', textAlign: 'center', background: PAPER, minHeight: '100vh' }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, fontStyle: 'italic', color: ACCENT }}>Erreur de chargement</h2>
        <p style={{ color: MUTED, marginTop: 12 }}>
          {deptError instanceof Error ? deptError.message : "Unité introuvable ou problème de connexion au serveur."}
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 24 }}>
          <Button variant="secondary" onClick={() => navigate('/departments')}>Retour à la liste</Button>
          <Button variant="primary" onClick={() => refetchDept()}>Réessayer</Button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: PAPER, minHeight: "100vh", fontFamily: sans, color: INK, padding: "0 0 100px" }}>
      
      {/* ── Navigation ── */}
      <nav style={{ padding: '24px 48px', borderBottom: `1px solid ${RULE}`, display: 'flex', alignItems: 'center', gap: 20 }}>
        <Button variant="ghost" size="sm" onClick={() => navigate('/departments')} leftIcon={<ArrowLeft size={14} />}>
          Liste des Unités
        </Button>
        <div style={{ width: 1, height: 20, background: RULE }} />
        <div style={{ fontFamily: mono, fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: T.muted }}>
          Fiche Unité Opérationnelle · ID-{String(department.id).padStart(3, '0')}
        </div>
      </nav>

      {/* ── Hero ── */}
      <header style={{ padding: '60px 48px 40px', borderBottom: `1px solid ${RULE}` }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
            <div style={{ 
              width: 100, height: 100, borderRadius: 28, background: 'white', border: `1px solid ${T.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.primary,
              boxShadow: '0 12px 24px rgba(0,0,0,0.04)'
            }}>
              <Building2 size={44} strokeWidth={1.5} />
            </div>
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.3em', color: T.muted, marginBottom: 8 }}>
                Sous-Direction Opérationnelle
              </div>
              <h1 style={{ fontFamily: serif, fontSize: 72, lineHeight: 0.9, margin: 0, fontWeight: 400 }}>
                {department.name}
              </h1>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <Button variant="secondary" size="md">Exporter Rapport</Button>
            <Button variant="primary" size="md">Nouvelle Affectation</Button>
          </div>
        </div>
      </header>

      {/* ── Stats ── */}
      <div style={{ 
        display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, 
        padding: '40px 48px', marginBottom: 20 
      }}>
        <StatCard label="Effectif Total" value={deptEmployees.length} icon={Users} color={INK} />
        <StatCard label="Plans de Formation" value={deptAssignments.length} icon={GraduationCap} color={T.primary} />
        <StatCard label="Taux de Complétion" value="84%" icon={Target} color={T.ok} />
        <StatCard label="Budget Consommé" value="1.2M" icon={Clock} color={T.warn} />
      </div>

      <div style={{ padding: '0 48px' }}>
        
        {/* ── Personnel List ── */}
        <SectionHeader title="Ressources Humaines" icon={Users} count={deptEmployees.length} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {deptEmployees.map(e => (
            <div 
              key={e.id}
              onClick={() => navigate(`/personnel/${e.id}`)}
              style={{ 
                background: 'white', padding: '20px', borderRadius: 16, border: `1px solid ${T.border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer',
                transition: 'all 200ms ease'
              }}
              onMouseEnter={(e) => (e.currentTarget as HTMLDivElement).style.borderColor = T.borderStrong}
              onMouseLeave={(e) => (e.currentTarget as HTMLDivElement).style.borderColor = T.border}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(0,0,0,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.muted }}>
                  <User size={18} />
                </div>
                <div>
                  <div style={{ fontFamily: serif, fontSize: 18, color: INK }}>{e.name}</div>
                  <div style={{ fontFamily: mono, fontSize: 8, textTransform: 'uppercase', color: T.muted }}>{e.speciality || "Agent"} · {e.grade}</div>
                </div>
              </div>
              <ArrowUpRight size={14} style={{ color: T.muted2 }} />
            </div>
          ))}
        </div>

        {/* ── Training Assignments ── */}
        <SectionHeader title="Suivi des Formations" icon={GraduationCap} count={deptAssignments.length} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {deptAssignments.map((a, i) => (
            <div
              key={i}
              onClick={() =>
                a.training_id && navigate(`/trainings/${a.training_id}/year/${a.year_id}`)
              }
              style={{
                background: 'white', padding: '20px 24px', borderRadius: 16, border: `1px solid ${T.border}`,
                display: 'grid', gridTemplateColumns: '1fr 120px 120px 40px', alignItems: 'center', gap: 20,
                cursor: a.training_id ? 'pointer' : 'default',
                transition: 'border-color 160ms, transform 160ms',
              }}
              onMouseEnter={(e) => {
                if (!a.training_id) return;
                (e.currentTarget as HTMLDivElement).style.borderColor = T.borderStrong;
                (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLDivElement).style.borderColor = T.border;
                (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)';
              }}
            >
              <div>
                <div style={{ fontFamily: serif, fontSize: 20, color: INK }}>{a.training?.title || "Chargement..."}</div>
                <div style={{ fontFamily: mono, fontSize: 9, color: T.muted, marginTop: 4, textTransform: 'uppercase' }}>
                  <MapPin size={8} style={{ display: 'inline', verticalAlign: -1 }} /> {a.training?.location || "Lieu non défini"} · {a.duration_days} Jours
                </div>
              </div>
              <div>
                <div style={{ fontFamily: mono, fontSize: 8, color: T.muted, textTransform: 'uppercase', marginBottom: 4 }}>Statut</div>
                <div style={{ 
                  display: 'inline-block', padding: '2px 8px', borderRadius: 4, background: a.status === 'completed' ? T.okSoft : T.warnSoft,
                  color: a.status === 'completed' ? T.ok : T.warn, fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: 'uppercase'
                }}>
                  {a.status}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: mono, fontSize: 8, color: T.muted, textTransform: 'uppercase', marginBottom: 4 }}>Sessions</div>
                <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 700 }}>01</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button variant="ghost" size="sm" style={{ width: 32, height: 32, padding: 0 }}>
                  <Info size={14} />
                </Button>
              </div>
            </div>
          ))}
          {deptAssignments.length === 0 && (
            <div style={{ padding: '60px', textAlign: 'center', background: 'rgba(0,0,0,0.02)', borderRadius: 20, border: `1px dashed ${T.borderStrong}` }}>
              <p style={{ fontFamily: serif, fontSize: 22, color: T.muted, fontStyle: 'italic' }}>Aucune formation programmée pour cette unité.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

const User = ({ size, ...props }: any) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

export default DepartmentProfile;

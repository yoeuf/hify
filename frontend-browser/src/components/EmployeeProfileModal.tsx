import { useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  GraduationCap, X, Briefcase, TrendingUp,
  CheckCircle2, XCircle, AlertCircle,
} from 'lucide-react'
import { api } from '../api/client'
import { T, serif, mono } from '../lib/tokens'

const GRADE_CONFIG: Record<string, { color: string; avatarBg: string; border: string; label: string }> = {
  cadre:     { color: '#3b82f6', avatarBg: '#dbeafe', border: '#93c5fd', label: 'Cadre'     },
  maitrise:  { color: '#10b981', avatarBg: '#d1fae5', border: '#6ee7b7', label: 'Maîtrise'  },
  execution: { color: '#f59e0b', avatarBg: '#fef3c7', border: '#fcd34d', label: 'Exécution' },
}

const OUTCOME_CONFIG = {
  completed: { color: '#22c55e', bg: 'rgba(34,197,94,0.06)',   border: 'rgba(34,197,94,0.18)',  Icon: CheckCircle2, label: 'Réalisée'  },
  absent:    { color: '#ef4444', bg: 'rgba(239,68,68,0.06)',   border: 'rgba(239,68,68,0.18)',  Icon: XCircle,      label: 'Absent'    },
  partial:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.06)',  border: 'rgba(245,158,11,0.18)', Icon: AlertCircle,  label: 'Partielle' },
}

export interface EmployeeForModal {
  id: number | null
  name: string
  speciality: string | null
  grade: string
  is_active: boolean
  start_date: string | null
  sub_department?: string | null
  metadata?: {
    job_title?: string | null
    birth_date?: string | null
    diploma?: string | null
    diploma_date?: string | null
  } | null
}

interface TrainingHistory {
  id: number | null
  employee_id: number
  assignment_id: number
  outcome: string
  completion_date: string | null
}

interface TrainingAssignment {
  id: number | null
  training_id: number
}

interface Training {
  id: number | null
  title: string
}

interface EmployeeProfileModalProps {
  employee: EmployeeForModal
  onClose: () => void
}

export default function EmployeeProfileModal({ employee, onClose }: EmployeeProfileModalProps) {
  const { data: histories = [] } = useQuery<TrainingHistory[]>({
    queryKey: ['my-training-histories'],
    queryFn: () => api.myTrainingHistories(),
  })
  const { data: assignments = [] } = useQuery<TrainingAssignment[]>({
    queryKey: ['my-training-assignments'],
    queryFn: () => api.myTrainingAssignments(),
  })
  const { data: trainings = [] } = useQuery<Training[]>({
    queryKey: ['trainings'],
    queryFn: () => api.trainings(),
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = 'unset'
    }
  }, [onClose])

  const assignmentMap = useMemo(() => new Map(assignments.map(a => [a.id, a])), [assignments])
  const trainingMap   = useMemo(() => new Map(trainings.map(t => [t.id, t])),   [trainings])

  const empHistories = useMemo(() =>
    histories
      .filter(h => h.employee_id === employee.id)
      .map(h => {
        const assignment = assignmentMap.get(h.assignment_id)
        const training   = assignment ? trainingMap.get(assignment.training_id) : null
        return { ...h, training }
      })
      .sort((a, b) => (b.completion_date || '').localeCompare(a.completion_date || '')),
    [histories, assignmentMap, trainingMap, employee.id]
  )

  const gradeCfg = GRADE_CONFIG[employee.grade?.toLowerCase() || ''] || GRADE_CONFIG.execution

  const tenure = employee.start_date
    ? `${new Date().getFullYear() - new Date(employee.start_date).getFullYear()} ans`
    : '—'

  const hasPersonalInfo = !!(
    employee.sub_department || employee.metadata?.job_title ||
    employee.metadata?.birth_date || employee.metadata?.diploma || employee.start_date
  )

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 24px' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(16,14,12,0.3)', backdropFilter: 'blur(6px)' }} />

      <div style={{
        position: 'relative', width: '100%', maxWidth: 900, height: '85vh',
        borderRadius: 28, boxShadow: '0 40px 100px -20px rgba(0,0,0,0.2)',
        background: T.bg, border: `1px solid ${T.border}`,
        overflow: 'hidden', display: 'flex', flexDirection: 'column',
        animation: 'empProfileFadeIn 280ms cubic-bezier(0.22,1,0.36,1)',
      }}>

        {/* Header */}
        <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 18, padding: '20px 28px', borderBottom: `1px solid ${T.border}` }}>
          <div style={{
            width: 48, height: 48, borderRadius: 14, flexShrink: 0,
            background: gradeCfg.avatarBg, color: gradeCfg.color,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, fontWeight: 800, fontFamily: serif,
            border: `2px solid ${gradeCfg.border}`,
          }}>
            {employee.name.charAt(0)}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
              <span style={{
                padding: '2px 8px', background: gradeCfg.avatarBg, color: gradeCfg.color,
                borderRadius: 5, fontSize: 9, fontWeight: 900, fontFamily: mono, textTransform: 'uppercase',
              }}>
                {gradeCfg.label}
              </span>
              <span style={{ fontFamily: mono, fontSize: 10, color: T.muted, opacity: 0.5 }}>
                REF-{String(employee.id).padStart(4, '0')}
              </span>
            </div>
            <h2 style={{ fontFamily: serif, fontSize: 30, fontWeight: 400, margin: 0, lineHeight: 1, color: T.ink }}>
              {employee.name}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5, fontSize: 12, color: T.muted }}>
              <Briefcase size={12} />
              <span>{employee.metadata?.job_title || employee.speciality || 'Agent'}</span>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{ width: 36, height: 36, borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.muted, flexShrink: 0 }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

          {/* Left sidebar */}
          <div style={{
            width: 256, flexShrink: 0, overflowY: 'auto',
            borderRight: `1px solid ${T.border}`,
            padding: '20px 18px', display: 'flex', flexDirection: 'column', gap: 12,
          }}>
            <div style={{ padding: '16px', background: 'rgba(0,0,0,0.02)', borderRadius: 16, border: `1px solid ${T.border}` }}>
              <StatRow icon={<GraduationCap size={13} />} label="Formations" value={String(empHistories.length)} />
              <StatRow icon={<TrendingUp size={13} />}    label="Ancienneté" value={tenure} last />
            </div>

            {hasPersonalInfo && (
              <div style={{ padding: '16px', background: 'rgba(0,0,0,0.02)', borderRadius: 16, border: `1px solid ${T.border}` }}>
                <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: 'uppercase', color: T.muted, letterSpacing: '0.12em', marginBottom: 12 }}>
                  Informations
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {employee.metadata?.job_title    && <InfoRow label="Poste"          value={employee.metadata.job_title} />}
                  {employee.sub_department         && <InfoRow label="Sous-direction" value={employee.sub_department} />}
                  {employee.start_date             && <InfoRow label="Date d'entrée"  value={new Date(employee.start_date).toLocaleDateString('fr-DZ')} />}
                  {employee.metadata?.birth_date   && <InfoRow label="Date naissance" value={new Date(employee.metadata.birth_date).toLocaleDateString('fr-DZ')} />}
                  {employee.metadata?.diploma      && <InfoRow label="Diplôme"        value={employee.metadata.diploma} />}
                  {employee.metadata?.diploma_date && <InfoRow label="Date diplôme"   value={new Date(employee.metadata.diploma_date).toLocaleDateString('fr-DZ')} />}
                </div>
              </div>
            )}
          </div>

          {/* Right: training history */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
              <GraduationCap size={16} style={{ color: T.primary }} />
              <span style={{ fontSize: 10, fontWeight: 800, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.12em', fontFamily: mono }}>
                Historique des formations
              </span>
              <span style={{ marginLeft: 'auto', fontFamily: mono, fontSize: 10, fontWeight: 700, color: T.muted, background: 'rgba(0,0,0,0.05)', padding: '2px 9px', borderRadius: 6 }}>
                {empHistories.length}
              </span>
            </div>

            {empHistories.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {empHistories.map((h, i) => {
                  const oc = OUTCOME_CONFIG[h.outcome as keyof typeof OUTCOME_CONFIG] || OUTCOME_CONFIG.partial
                  const { Icon } = oc
                  return (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '12px 14px', background: 'rgba(0,0,0,0.02)',
                      borderRadius: 12, border: `1px solid ${T.border}`,
                    }}>
                      <div style={{
                        width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                        background: oc.bg, color: oc.color,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        border: `1px solid ${oc.border}`,
                      }}>
                        <Icon size={14} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: T.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {h.training?.title || 'Formation inconnue'}
                        </div>
                        <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>
                          {h.completion_date
                            ? new Date(h.completion_date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
                            : 'En cours'}
                        </div>
                      </div>
                      <span style={{ fontSize: 9, fontWeight: 900, textTransform: 'uppercase', color: oc.color, flexShrink: 0, letterSpacing: '0.06em' }}>
                        {oc.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 40px', border: `1px dashed ${T.border}`, borderRadius: 16, opacity: 0.6 }}>
                <GraduationCap size={32} style={{ color: T.muted, marginBottom: 12, opacity: 0.4 }} />
                <p style={{ fontFamily: serif, fontSize: 15, color: T.muted, margin: 0 }}>Aucune formation enregistrée</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes empProfileFadeIn {
          from { opacity: 0; transform: scale(0.97) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  )
}

function StatRow({ icon, label, value, last }: { icon: React.ReactNode; label: string; value: string; last?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 4px', borderBottom: last ? 'none' : '1px solid rgba(0,0,0,0.05)' }}>
      <span style={{ color: T.muted, opacity: 0.6, flexShrink: 0 }}>{icon}</span>
      <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: T.muted, flex: 1 }}>{label}</span>
      <span style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: T.ink }}>{value}</span>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, textTransform: 'uppercase', color: T.muted, letterSpacing: '0.08em', marginBottom: 3, opacity: 0.7 }}>{label}</div>
      <div style={{ fontSize: 12, fontWeight: 600, color: T.ink }}>{value}</div>
    </div>
  )
}

import { useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  X, BookOpen, Users, CheckCircle2, XCircle, AlertCircle, Clock, CalendarDays,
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

const STATUS_DISPLAY: Record<string, { label: string; color: string; bg: string; border: string }> = {
  pending:   { label: 'Planifiée', color: '#6366f1', bg: '#eef2ff', border: '#c7d2fe' },
  on_going:  { label: 'En cours',  color: '#3b82f6', bg: '#dbeafe', border: '#bfdbfe' },
  completed: { label: 'Réalisée',  color: '#22c55e', bg: '#f0fdf4', border: '#bbf7d0' },
  cancelled: { label: 'Annulée',   color: '#6b7280', bg: '#f9fafb', border: '#e5e7eb' },
  urgent:    { label: 'Urgente',   color: '#e4241c', bg: '#fef2f2', border: '#fecaca' },
}

interface EmployeeItem {
  id: number | null
  name: string
  speciality: string | null
  grade: string
}

interface TrainingHistory {
  id: number | null
  employee_id: number
  assignment_id: number
  outcome: string
  completion_date: string | null
}

export interface AssignmentForModal {
  id: number | null
  training_id: number
  year_id: number
  duration_days: number
  status: string
  notes: string | null
}

export interface TrainingForModal {
  id: number | null
  title: string
  location: string | null
  is_internal: boolean
}

export interface YearForModal {
  id: number | null
  value: number
}

interface FormationDetailModalProps {
  assignment: AssignmentForModal
  training: TrainingForModal | undefined
  year: YearForModal | undefined
  onClose: () => void
}

function parseQuota(notes: string | null): Record<string, number> | null {
  if (!notes) return null
  try {
    const parsed = JSON.parse(notes)
    if (parsed?.quota && typeof parsed.quota === 'object') return parsed.quota
  } catch {}
  return null
}

export default function FormationDetailModal({ assignment, training, year, onClose }: FormationDetailModalProps) {
  const { data: employees = [] } = useQuery<EmployeeItem[]>({
    queryKey: ['my-employees'],
    queryFn: () => api.myEmployees(),
  })
  const { data: histories = [] } = useQuery<TrainingHistory[]>({
    queryKey: ['my-training-histories'],
    queryFn: () => api.myTrainingHistories(),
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

  const assignmentHistories = useMemo(
    () => histories.filter(h => h.assignment_id === assignment.id),
    [histories, assignment.id]
  )

  const { enrolledEmployees, notEnrolledEmployees, historyByEmployee } = useMemo(() => {
    const enrolledIds = new Set(assignmentHistories.map(h => h.employee_id))
    const byEmployee = new Map<number, TrainingHistory>()
    assignmentHistories.forEach(h => byEmployee.set(h.employee_id, h))
    return {
      enrolledEmployees:    employees.filter(e => e.id !== null && enrolledIds.has(e.id as number)),
      notEnrolledEmployees: employees.filter(e => e.id !== null && !enrolledIds.has(e.id as number)),
      historyByEmployee:    byEmployee,
    }
  }, [employees, assignmentHistories])

  const statusCfg = STATUS_DISPLAY[assignment.status] || STATUS_DISPLAY.pending
  const quota = parseQuota(assignment.notes)

  const isCompleted = assignment.status === 'completed'
  const isOngoing   = assignment.status === 'on_going'
  const isPlanned   = assignment.status === 'pending'
  const isCancelled = assignment.status === 'cancelled'

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 24px' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(16,14,12,0.3)', backdropFilter: 'blur(6px)' }} />

      <div style={{
        position: 'relative', width: '100%', maxWidth: 680,
        maxHeight: '85vh', borderRadius: 28,
        boxShadow: '0 40px 100px -20px rgba(0,0,0,0.2)',
        background: T.bg, border: `1px solid ${T.border}`,
        overflow: 'hidden', display: 'flex', flexDirection: 'column',
        animation: 'formDetailFadeIn 280ms cubic-bezier(0.22,1,0.36,1)',
      }}>

        {/* Header */}
        <div style={{ flexShrink: 0, padding: '22px 26px', borderBottom: `1px solid ${T.border}` }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
            <div style={{
              width: 42, height: 42, borderRadius: 12, flexShrink: 0,
              background: 'rgba(228,36,28,0.06)', color: T.primary,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <BookOpen size={18} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7, flexWrap: 'wrap' }}>
                <span style={{
                  padding: '3px 10px', borderRadius: 7,
                  background: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.border}`,
                  fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em',
                }}>
                  {statusCfg.label}
                </span>
                <span style={{
                  padding: '3px 9px', borderRadius: 6,
                  background: training?.is_internal ? '#eff6ff' : '#fffbeb',
                  color: training?.is_internal ? '#3b82f6' : '#f59e0b',
                  border: `1px solid ${training?.is_internal ? '#93c5fd' : '#fcd34d'}`,
                  fontSize: 9, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em',
                }}>
                  {training?.is_internal ? 'Interne' : 'Externe'}
                </span>
              </div>

              <h2 style={{ fontFamily: serif, fontSize: 22, fontWeight: 400, margin: 0, lineHeight: 1.2, color: T.ink }}>
                {training?.title || `Formation #${assignment.training_id}`}
              </h2>

              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8, flexWrap: 'wrap' }}>
                {training?.location && (
                  <span style={{ fontSize: 12, color: T.muted }}>{training.location}</span>
                )}
                {year && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: T.muted, fontFamily: mono }}>
                    <CalendarDays size={11} /> {year.value}
                  </span>
                )}
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: T.muted }}>
                  <Clock size={11} /> {assignment.duration_days}j
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.muted, flexShrink: 0 }}
            >
              <X size={15} />
            </button>
          </div>

          {quota && (
            <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
              {(['cadre', 'maitrise', 'execution'] as const).map(g => {
                const count = quota[g] ?? 0
                if (!count) return null
                const cfg = GRADE_CONFIG[g]
                return (
                  <span key={g} style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '4px 10px', borderRadius: 7,
                    background: cfg.avatarBg, border: `1px solid ${cfg.border}`,
                    fontSize: 11, fontWeight: 700, color: cfg.color,
                  }}>
                    {cfg.label} — {count}
                  </span>
                )
              })}
            </div>
          )}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 26px' }}>
          {isCancelled ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 40px', border: `1px dashed ${T.border}`, borderRadius: 16, opacity: 0.5 }}>
              <Users size={32} style={{ color: T.muted, marginBottom: 12 }} />
              <p style={{ fontFamily: serif, fontSize: 15, color: T.muted, margin: 0 }}>Formation annulée</p>
            </div>
          ) : isCompleted ? (
            <>
              <SectionLabel count={enrolledEmployees.length} label="Agents ayant réalisé cette formation" />
              <EmployeeHistoryList employees={enrolledEmployees} historyByEmployee={historyByEmployee} showOutcome />
            </>
          ) : isOngoing ? (
            <>
              <SectionLabel count={enrolledEmployees.length} label="Agents enrôlés dans cette formation" />
              <EmployeeHistoryList employees={enrolledEmployees} historyByEmployee={historyByEmployee} showOutcome={false} />
            </>
          ) : isPlanned ? (
            <>
              <SectionLabel count={notEnrolledEmployees.length} label="Agents n'ayant pas encore réalisé cette formation" />
              <EmployeePlainList employees={notEnrolledEmployees} />
            </>
          ) : null}
        </div>
      </div>

      <style>{`
        @keyframes formDetailFadeIn {
          from { opacity: 0; transform: scale(0.97) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  )
}

function SectionLabel({ count, label }: { count: number; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
      <Users size={14} style={{ color: T.primary }} />
      <span style={{ fontSize: 10, fontWeight: 800, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.12em', fontFamily: mono }}>
        {label}
      </span>
      <span style={{ marginLeft: 'auto', fontFamily: mono, fontSize: 10, fontWeight: 700, color: T.muted, background: 'rgba(0,0,0,0.05)', padding: '2px 9px', borderRadius: 6 }}>
        {count}
      </span>
    </div>
  )
}

function EmployeeHistoryList({ employees, historyByEmployee, showOutcome }: {
  employees: EmployeeItem[]
  historyByEmployee: Map<number, TrainingHistory>
  showOutcome: boolean
}) {
  if (employees.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', border: `1px dashed ${T.border}`, borderRadius: 14, opacity: 0.5 }}>
        <Users size={28} style={{ color: T.muted, margin: '0 auto 10px', display: 'block' }} />
        <p style={{ fontFamily: serif, fontSize: 14, color: T.muted, margin: 0 }}>Aucun agent enregistré</p>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {employees.map(e => {
        const history  = historyByEmployee.get(e.id as number)
        const gradeCfg = GRADE_CONFIG[e.grade?.toLowerCase() || ''] || GRADE_CONFIG.execution
        const oc       = history ? (OUTCOME_CONFIG[history.outcome as keyof typeof OUTCOME_CONFIG] || OUTCOME_CONFIG.partial) : null

        return (
          <div key={e.id} style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '11px 14px', background: 'rgba(0,0,0,0.02)',
            borderRadius: 12, border: `1px solid ${T.border}`,
          }}>
            <div style={{
              width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
              background: gradeCfg.avatarBg, color: gradeCfg.color,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: 13,
            }}>
              {e.name.charAt(0)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: T.ink }}>{e.name}</div>
              {e.speciality && <div style={{ fontSize: 11, color: T.muted, marginTop: 1 }}>{e.speciality}</div>}
            </div>
            <span style={{
              padding: '2px 8px', background: gradeCfg.avatarBg, color: gradeCfg.color,
              borderRadius: 5, fontSize: 9, fontWeight: 800, textTransform: 'uppercase', flexShrink: 0,
            }}>
              {gradeCfg.label}
            </span>
            {showOutcome && oc && (
              <>
                <span style={{
                  padding: '3px 9px', borderRadius: 7,
                  background: oc.bg, color: oc.color, border: `1px solid ${oc.border}`,
                  fontSize: 9, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', flexShrink: 0,
                }}>
                  {oc.label}
                </span>
                {history?.completion_date && (
                  <span style={{ fontFamily: mono, fontSize: 10, color: T.muted, flexShrink: 0 }}>
                    {new Date(history.completion_date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                )}
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}

function EmployeePlainList({ employees }: { employees: EmployeeItem[] }) {
  if (employees.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', border: `1px dashed ${T.border}`, borderRadius: 14, opacity: 0.5 }}>
        <CheckCircle2 size={28} style={{ color: '#22c55e', margin: '0 auto 10px', display: 'block' }} />
        <p style={{ fontFamily: serif, fontSize: 14, color: T.muted, margin: 0 }}>Tous les agents ont réalisé cette formation</p>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {employees.map(e => {
        const gradeCfg = GRADE_CONFIG[e.grade?.toLowerCase() || ''] || GRADE_CONFIG.execution
        return (
          <div key={e.id} style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '11px 14px', background: 'rgba(0,0,0,0.02)',
            borderRadius: 12, border: `1px solid ${T.border}`,
          }}>
            <div style={{
              width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
              background: gradeCfg.avatarBg, color: gradeCfg.color,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: 13,
            }}>
              {e.name.charAt(0)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: T.ink }}>{e.name}</div>
              {e.speciality && <div style={{ fontSize: 11, color: T.muted, marginTop: 1 }}>{e.speciality}</div>}
            </div>
            <span style={{
              padding: '2px 8px', background: gradeCfg.avatarBg, color: gradeCfg.color,
              borderRadius: 5, fontSize: 9, fontWeight: 800, textTransform: 'uppercase', flexShrink: 0,
            }}>
              {gradeCfg.label}
            </span>
            <span style={{ fontFamily: mono, fontSize: 10, color: T.muted, flexShrink: 0 }}>Non réalisée</span>
          </div>
        )
      })}
    </div>
  )
}

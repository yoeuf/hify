import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Search, Loader2, BookOpen, CalendarDays,
  CheckCircle2, Clock, X, ChevronRight,
} from 'lucide-react'
import { api } from '../api/client'
import { T, serif, sans, mono } from '../lib/tokens'
import FormationDetailModal from '../components/FormationDetailModal'
import type { AssignmentForModal, TrainingForModal, YearForModal } from '../components/FormationDetailModal'

interface Training {
  id: number | null
  title: string
  location: string | null
  category: string
  is_internal: boolean
}

interface TrainingAssignment {
  id: number | null
  training_id: number
  department_id: number
  year_id: number
  duration_days: number
  status: string
  is_reallocated: boolean
  budget_override: number | null
  notes: string | null
}

interface TrainingHistory {
  id: number | null
  employee_id: number
  assignment_id: number
  outcome: string
  completion_date: string | null
}

interface Employee {
  id: number | null
  name: string
  speciality: string | null
  grade: string
}

interface Year {
  id: number | null
  value: number
}

const GRADE_CFG = {
  cadre:     { label: 'Cadre',     short: 'C', color: '#3b82f6', bg: '#dbeafe', border: '#93c5fd' },
  maitrise:  { label: 'Maîtrise',  short: 'M', color: '#10b981', bg: '#d1fae5', border: '#6ee7b7' },
  execution: { label: 'Exécution', short: 'E', color: '#f59e0b', bg: '#fef3c7', border: '#fcd34d' },
} as const

function parseQuota(notes: string | null): Record<string, number> | null {
  if (!notes) return null
  try {
    const parsed = JSON.parse(notes)
    if (parsed?.quota && typeof parsed.quota === 'object') return parsed.quota
  } catch {}
  return null
}

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  pending:   { label: 'Planifiée',  color: '#6366f1', bg: '#eef2ff', border: '#c7d2fe' },
  urgent:    { label: 'Urgente',    color: '#e4241c', bg: '#fef2f2', border: '#fecaca' },
  on_going:  { label: 'En cours',   color: '#3b82f6', bg: '#dbeafe', border: '#bfdbfe' },
  completed: { label: 'Réalisée',   color: '#22c55e', bg: '#f0fdf4', border: '#bbf7d0' },
  cancelled: { label: 'Annulée',    color: '#6b7280', bg: '#f9fafb', border: '#e5e7eb' },
}

const OUTCOME_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  completed: { label: 'Réalisée', color: '#22c55e', bg: '#f0fdf4', border: '#bbf7d0' },
  absent:    { label: 'Absent',   color: '#ef4444', bg: '#fef2f2', border: '#fecaca' },
  partial:   { label: 'Partielle', color: '#f59e0b', bg: '#fffbeb', border: '#fcd34d' },
}

const TH: React.CSSProperties = {
  padding: '13px 20px',
  fontSize: 10,
  fontWeight: 800,
  textTransform: 'uppercase',
  letterSpacing: '0.12em',
  color: T.muted,
  textAlign: 'left',
}

export default function FormationsPage() {
  const [tab, setTab] = useState<'assignments' | 'history'>('assignments')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedAssignment, setSelectedAssignment] = useState<{
    assignment: AssignmentForModal
    training: TrainingForModal | undefined
    year: YearForModal | undefined
  } | null>(null)

  const { data: assignments = [], isLoading: l1 } = useQuery<TrainingAssignment[]>({
    queryKey: ['my-training-assignments'],
    queryFn: () => api.myTrainingAssignments(),
  })

  const { data: histories = [], isLoading: l2 } = useQuery<TrainingHistory[]>({
    queryKey: ['my-training-histories'],
    queryFn: () => api.myTrainingHistories(),
  })

  const { data: trainings = [] } = useQuery<Training[]>({
    queryKey: ['trainings'],
    queryFn: () => api.trainings(),
  })

  const { data: employees = [] } = useQuery<Employee[]>({
    queryKey: ['my-employees'],
    queryFn: () => api.myEmployees(),
  })

  const { data: years = [] } = useQuery<Year[]>({
    queryKey: ['years'],
    queryFn: () => api.years(),
  })

  const trainingMap = useMemo(() => new Map(trainings.map((t) => [t.id, t])), [trainings])
  const employeeMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees])
  const yearMap = useMemo(() => new Map(years.map((y) => [y.id, y])), [years])
  const assignmentMap = useMemo(() => new Map(assignments.map((a) => [a.id, a])), [assignments])

  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) => {
      const training = trainingMap.get(a.training_id)
      const q = search.toLowerCase()
      const matchSearch = !q || training?.title.toLowerCase().includes(q) || training?.location?.toLowerCase().includes(q)
      const matchStatus = statusFilter === 'ALL' || a.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [assignments, trainingMap, search, statusFilter])

  const filteredHistories = useMemo(() => {
    return histories.filter((h) => {
      const emp = employeeMap.get(h.employee_id)
      const assignment = assignmentMap.get(h.assignment_id)
      const training = assignment ? trainingMap.get(assignment.training_id) : null
      const q = search.toLowerCase()
      const matchSearch = !q || emp?.name.toLowerCase().includes(q) || training?.title.toLowerCase().includes(q)
      const matchStatus = statusFilter === 'ALL' || h.outcome === statusFilter
      return matchSearch && matchStatus
    })
  }, [histories, employeeMap, assignmentMap, trainingMap, search, statusFilter])

  const isLoading = l1 || l2

  const assignmentStats = useMemo(() => ({
    total: assignments.length,
    completed: assignments.filter((a) => a.status === 'completed').length,
    pending: assignments.filter((a) => a.status === 'pending').length,
  }), [assignments])

  if (isLoading) {
    return (
      <div style={{ height: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <Loader2 className="animate-spin" size={32} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', color: T.muted, textTransform: 'uppercase' }}>
          Chargement des formations…
        </span>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 40, gap: 24 }}>
        <div>
          <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: '0.24em', textTransform: 'uppercase', color: T.muted, marginBottom: 12 }}>
            Hify · Formations
          </div>
          <h1 style={{ fontFamily: serif, fontSize: 48, fontWeight: 400, margin: 0, lineHeight: 1, color: T.ink }}>
            Formations
          </h1>
          <p style={{ color: T.ink2, fontSize: 15, marginTop: 12, maxWidth: 520 }}>
            Suivi du plan de formation et de l'historique de votre direction.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <Stat label="Total" value={assignmentStats.total} />
          <Stat label="Réalisées" value={assignmentStats.completed} />
          <Stat label="En cours" value={assignmentStats.pending} />
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 2, background: 'rgba(0,0,0,0.03)', padding: 4, borderRadius: 12, marginBottom: 24, width: 'fit-content' }}>
        {([
          { key: 'assignments', label: 'Plan de formation', icon: <BookOpen size={13} /> },
          { key: 'history',     label: 'Historique',        icon: <CalendarDays size={13} /> },
        ] as const).map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => { setTab(key); setSearch(''); setStatusFilter('ALL') }}
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '8px 18px', borderRadius: 9, border: 'none',
              cursor: 'pointer', fontSize: 13, fontWeight: 700,
              background: tab === key ? '#fff' : 'transparent',
              color: tab === key ? T.primary : T.muted,
              boxShadow: tab === key ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 200ms',
            }}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24,
        padding: '10px 14px', background: T.surface,
        border: `1px solid ${T.border}`, borderRadius: 16,
        boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
      }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: T.muted }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === 'assignments' ? 'Rechercher par intitulé de formation…' : 'Rechercher par agent ou formation…'}
            style={{
              width: '100%', padding: '9px 32px 9px 36px',
              borderRadius: 10, border: `1px solid ${T.border}`,
              background: T.bg, fontFamily: sans, fontSize: 14,
              outline: 'none', color: T.ink, boxSizing: 'border-box',
            }}
          />
          {search && (
            <button onClick={() => setSearch('')} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: T.muted, display: 'flex' }}>
              <X size={13} />
            </button>
          )}
        </div>

        {tab === 'assignments' ? (
          <div style={{ display: 'flex', background: 'rgba(0,0,0,0.03)', padding: 3, borderRadius: 10, gap: 2 }}>
            {(['ALL', 'pending', 'on_going', 'completed', 'cancelled'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                style={{
                  padding: '5px 10px', borderRadius: 7, border: 'none',
                  cursor: 'pointer', fontSize: 10, fontWeight: 800,
                  background: statusFilter === s ? '#fff' : 'transparent',
                  color: statusFilter === s ? (s === 'ALL' ? T.primary : STATUS_CFG[s]?.color ?? T.primary) : T.muted,
                  boxShadow: statusFilter === s ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                  transition: 'all 180ms',
                }}
              >
                {s === 'ALL' ? 'Tous' : STATUS_CFG[s].label}
              </button>
            ))}
          </div>
        ) : (
          <div style={{ display: 'flex', background: 'rgba(0,0,0,0.03)', padding: 3, borderRadius: 10, gap: 2 }}>
            {(['ALL', 'completed', 'absent', 'partial'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                style={{
                  padding: '5px 10px', borderRadius: 7, border: 'none',
                  cursor: 'pointer', fontSize: 10, fontWeight: 800,
                  background: statusFilter === s ? '#fff' : 'transparent',
                  color: statusFilter === s ? (s === 'ALL' ? T.primary : OUTCOME_CFG[s]?.color ?? T.primary) : T.muted,
                  boxShadow: statusFilter === s ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                  transition: 'all 180ms',
                }}
              >
                {s === 'ALL' ? 'Tous' : OUTCOME_CFG[s].label}
              </button>
            ))}
          </div>
        )}

        <div style={{ fontFamily: mono, fontSize: 10, color: T.muted, flexShrink: 0 }}>
          {tab === 'assignments' ? `${filteredAssignments.length} / ${assignments.length}` : `${filteredHistories.length} / ${histories.length}`}
        </div>
      </div>

      {tab === 'assignments' ? (
        filteredAssignments.length === 0 ? (
          <EmptyState label="Aucune formation trouvée" />
        ) : (
          <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 18, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'rgba(0,0,0,0.02)', borderBottom: `1px solid ${T.border}` }}>
                  <th style={TH}>Formation</th>
                  <th style={TH}>Lieu</th>
                  <th style={TH}>Année</th>
                  <th style={TH}>Durée</th>
                  <th style={TH}>Type</th>
                  <th style={TH}>Statut</th>
                  <th style={{ ...TH, width: 40 }} />
                </tr>
              </thead>
              <tbody>
                {filteredAssignments.map((a, idx) => {
                  const training = trainingMap.get(a.training_id)
                  const year = yearMap.get(a.year_id)
                  const cfg = STATUS_CFG[a.status] ?? STATUS_CFG['pending']
                  return (
                    <tr
                      key={a.id}
                      className="form-row"
                      onClick={() => setSelectedAssignment({ assignment: a, training, year })}
                      style={{
                        borderBottom: idx < filteredAssignments.length - 1 ? `1px solid ${T.border}` : 'none',
                        transition: 'background 140ms',
                        cursor: 'pointer',
                      }}
                    >
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 32, height: 32, borderRadius: 9,
                            background: 'rgba(228,36,28,0.06)', color: T.primary,
                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                          }}>
                            <BookOpen size={14} />
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: T.ink }}>{training?.title ?? `Formation #${a.training_id}`}</div>
                            <QuotaDisplay notes={a.notes} />
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px', fontSize: 13, color: T.ink2 }}>
                        {training?.location ?? <span style={{ color: T.muted }}>—</span>}
                      </td>
                      <td style={{ padding: '14px 20px', fontFamily: mono, fontSize: 12, color: T.ink2 }}>
                        {year ? year.value : `#${a.year_id}`}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13, color: T.ink2 }}>
                          <Clock size={12} style={{ color: T.muted }} />
                          {a.duration_days}j
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center',
                          padding: '3px 9px', borderRadius: 6,
                          background: training?.is_internal ? '#eff6ff' : '#fffbeb',
                          color: training?.is_internal ? '#3b82f6' : '#f59e0b',
                          border: `1px solid ${training?.is_internal ? '#93c5fd' : '#fcd34d'}`,
                          fontSize: 9, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em',
                        }}>
                          {training?.is_internal ? 'Interne' : 'Externe'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center',
                          padding: '3px 10px', borderRadius: 7,
                          background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`,
                          fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em',
                        }}>
                          {cfg.label}
                        </span>
                      </td>
                      <td style={{ padding: '14px 12px' }}>
                        <ChevronRight size={14} style={{ color: T.muted }} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        filteredHistories.length === 0 ? (
          <EmptyState label="Aucun historique trouvé" />
        ) : (
          <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 18, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'rgba(0,0,0,0.02)', borderBottom: `1px solid ${T.border}` }}>
                  <th style={TH}>Agent</th>
                  <th style={TH}>Formation</th>
                  <th style={TH}>Date</th>
                  <th style={TH}>Résultat</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistories.map((h, idx) => {
                  const emp = employeeMap.get(h.employee_id)
                  const assignment = assignmentMap.get(h.assignment_id)
                  const training = assignment ? trainingMap.get(assignment.training_id) : null
                  const cfg = OUTCOME_CFG[h.outcome] ?? OUTCOME_CFG['completed']
                  return (
                    <tr
                      key={h.id}
                      className="form-row"
                      style={{
                        borderBottom: idx < filteredHistories.length - 1 ? `1px solid ${T.border}` : 'none',
                        transition: 'background 140ms',
                      }}
                    >
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 32, height: 32, borderRadius: '50%',
                            background: 'rgba(0,0,0,0.04)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 700, fontSize: 13, color: T.ink2, flexShrink: 0,
                          }}>
                            {emp?.name.charAt(0) ?? '?'}
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: T.ink }}>{emp?.name ?? `Agent #${h.employee_id}`}</div>
                            <div style={{ fontSize: 10, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 2 }}>
                              {emp?.speciality ?? ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <CheckCircle2 size={13} style={{ color: T.muted, flexShrink: 0 }} />
                          <span style={{ fontSize: 13, color: T.ink }}>{training?.title ?? `Formation #${assignment?.training_id ?? '?'}`}</span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px', fontFamily: mono, fontSize: 12, color: T.ink2 }}>
                        {h.completion_date
                          ? new Date(h.completion_date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
                          : <span style={{ color: T.muted }}>—</span>}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center',
                          padding: '3px 10px', borderRadius: 7,
                          background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`,
                          fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em',
                        }}>
                          {cfg.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      <style>{`
        .form-row:hover { background: rgba(228,36,28,0.02) !important; }
      `}</style>

      {selectedAssignment && (
        <FormationDetailModal
          assignment={selectedAssignment.assignment}
          training={selectedAssignment.training}
          year={selectedAssignment.year}
          onClose={() => setSelectedAssignment(null)}
        />
      )}
    </div>
  )
}

function QuotaDisplay({ notes }: { notes: string | null }) {
  const quota = parseQuota(notes)

  if (!quota) {
    if (notes) {
      return <div style={{ fontSize: 10, color: T.muted, marginTop: 2, fontFamily: mono }}>{notes}</div>
    }
    return null
  }

  const grades = (['cadre', 'maitrise', 'execution'] as const).filter(g => (quota[g] ?? 0) > 0)
  if (grades.length === 0) return null

  return (
    <div style={{ display: 'flex', gap: 5, marginTop: 5, flexWrap: 'wrap' }}>
      {grades.map(g => {
        const cfg = GRADE_CFG[g]
        const count = quota[g] ?? 0
        return (
          <span
            key={g}
            title={`${cfg.label} : ${count} place${count !== 1 ? 's' : ''}`}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '2px 7px', borderRadius: 5,
              background: cfg.bg, border: `1px solid ${cfg.border}`,
              fontSize: 10, fontWeight: 700, color: cfg.color,
              lineHeight: 1.4,
            }}
          >
            <span style={{
              width: 14, height: 14, borderRadius: 3,
              background: cfg.color, color: '#fff',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 8, fontWeight: 900, flexShrink: 0,
            }}>
              {cfg.short}
            </span>
            {count}
          </span>
        )
      })}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ textAlign: 'right' }}>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: T.muted, marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: serif, fontSize: 32, color: T.ink, lineHeight: 1 }}>{value}</div>
    </div>
  )
}

function EmptyState({ label }: { label: string }) {
  return (
    <div style={{ padding: '80px 20px', textAlign: 'center' }}>
      <BookOpen size={48} style={{ color: T.muted, opacity: 0.15, margin: '0 auto 16px' }} />
      <h3 style={{ fontFamily: serif, fontSize: 22, color: T.muted, margin: 0 }}>{label}</h3>
      <p style={{ color: T.muted, fontSize: 14, marginTop: 8 }}>Essayez d'ajuster vos filtres.</p>
    </div>
  )
}

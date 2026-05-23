import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Search, ShieldCheck, Loader2, ArrowRight,
  LayoutGrid, List, Users,
} from 'lucide-react'
import { useAuthStore } from '../store/auth'
import { api } from '../api/client'
import { T, serif, sans, mono } from '../lib/tokens'
import EmployeeProfileModal from '../components/EmployeeProfileModal'

interface Employee {
  id: number | null
  name: string
  speciality: string | null
  grade: string
  department_id: number | null
  budget_profile_id: number | null
  ate_status: string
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

interface Department {
  id: number | null
  name: string
}

const GRADE_CONFIG: Record<string, { color: string; bg: string; avatarBg: string; border: string }> = {
  cadre:      { color: '#3b82f6', bg: '#eff6ff', avatarBg: '#dbeafe', border: '#93c5fd' },
  maitrise:   { color: '#10b981', bg: '#f0fdf4', avatarBg: '#d1fae5', border: '#6ee7b7' },
  execution:  { color: '#f59e0b', bg: '#fffbeb', avatarBg: '#fef3c7', border: '#fcd34d' },
}

const TH_STYLE: React.CSSProperties = {
  padding: '14px 20px',
  fontSize: 11,
  fontWeight: 800,
  textTransform: 'uppercase',
  letterSpacing: '0.12em',
  color: T.muted,
}

export default function EmployeesPage() {
  const user = useAuthStore((s) => s.user)
  const [search, setSearch] = useState('')
  const [gradeFilter, setGradeFilter] = useState('ALL')
  const [ateFilter, setAteFilter] = useState(false)
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table')
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)

  const { data: employees = [], isLoading: loadingEmp } = useQuery<Employee[]>({
    queryKey: ['my-employees'],
    queryFn: () => api.myEmployees(),
  })

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => api.departments(),
  })

  const deptName = departments.find((d) => d.id === user?.department_id)?.name ?? 'Your Department'

  const filtered = useMemo(() => {
    return employees.filter((e) => {
      const q = search.toLowerCase()
      const matchSearch = e.name.toLowerCase().includes(q) || (e.speciality?.toLowerCase().includes(q) ?? false)
      const matchGrade = gradeFilter === 'ALL' || e.grade?.toLowerCase() === gradeFilter.toLowerCase()
      const matchAte = !ateFilter || e.ate_status === 'active'
      return matchSearch && matchGrade && matchAte
    })
  }, [employees, search, gradeFilter, ateFilter])

  if (loadingEmp) {
    return (
      <div style={{ height: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <Loader2 className="animate-spin" size={32} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', color: T.muted, textTransform: 'uppercase' }}>
          Chargement de l'effectif…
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
            Hify · Personnel
          </div>
          <h1 style={{ fontFamily: serif, fontSize: 48, fontWeight: 400, margin: 0, lineHeight: 1, color: T.ink }}>
            {deptName}
          </h1>
          <p style={{ color: T.ink2, fontSize: 15, marginTop: 12, maxWidth: 520 }}>
            Consultez et recherchez les agents de votre direction.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <Stat label="Total" value={employees.length} />
          <Stat label="Filtrés" value={filtered.length} />
        </div>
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
            placeholder="Rechercher par nom ou spécialité…"
            style={{
              width: '100%', padding: '9px 12px 9px 36px',
              borderRadius: 10, border: `1px solid ${T.border}`,
              background: T.bg, fontFamily: sans, fontSize: 14,
              outline: 'none', color: T.ink, boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ display: 'flex', background: 'rgba(0,0,0,0.03)', padding: 3, borderRadius: 10 }}>
          {['ALL', 'CADRE', 'MAITRISE', 'EXECUTION'].map((g) => (
            <button
              key={g}
              onClick={() => setGradeFilter(g)}
              style={{
                padding: '6px 11px', borderRadius: 8, border: 'none',
                cursor: 'pointer', fontSize: 11, fontWeight: 700, letterSpacing: '0.02em',
                background: gradeFilter === g ? '#fff' : 'transparent',
                color: gradeFilter === g ? T.primary : T.muted,
                boxShadow: gradeFilter === g ? '0 2px 6px rgba(0,0,0,0.05)' : 'none',
                transition: 'all 200ms',
              }}
            >
              {g}
            </button>
          ))}
        </div>

        <button
          onClick={() => setAteFilter((a) => !a)}
          style={{
            padding: '6px 13px', borderRadius: 8,
            border: `1px solid ${ateFilter ? '#22c55e' : T.border}`,
            cursor: 'pointer', fontSize: 10, fontWeight: 800,
            letterSpacing: '0.1em', textTransform: 'uppercase',
            background: ateFilter ? '#22c55e15' : 'transparent',
            color: ateFilter ? '#22c55e' : T.muted,
            boxShadow: ateFilter ? '0 2px 8px #22c55e22' : 'none',
            transition: 'all 200ms', display: 'flex', alignItems: 'center', gap: 5,
          }}
        >
          <ShieldCheck size={12} /> ATE
        </button>

        <div style={{ display: 'flex', background: 'rgba(0,0,0,0.03)', padding: 3, borderRadius: 10, gap: 2 }}>
          {(['table', 'cards'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              style={{
                width: 34, height: 34, borderRadius: 8, border: 'none',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: viewMode === mode ? '#fff' : 'transparent',
                color: viewMode === mode ? T.primary : T.muted,
                boxShadow: viewMode === mode ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 200ms',
              }}
            >
              {mode === 'table' ? <List size={15} /> : <LayoutGrid size={15} />}
            </button>
          ))}
        </div>
      </div>

      {viewMode === 'table' ? (
        <div style={{
          background: T.surface, border: `1px solid ${T.border}`,
          borderRadius: 18, overflow: 'hidden',
          boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'rgba(0,0,0,0.02)', borderBottom: `1px solid ${T.border}` }}>
                <th style={TH_STYLE}>Agent</th>
                <th style={TH_STYLE}>Grade</th>
                <th style={TH_STYLE}>Spécialité</th>
                <th style={TH_STYLE}>Statut</th>
                <th style={TH_STYLE}>Entrée</th>
                <th style={{ ...TH_STYLE, textAlign: 'right' }}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e, idx) => {
                const cfg = GRADE_CONFIG[e.grade?.toLowerCase() ?? '']
                return (
                  <tr
                    key={e.id ?? e.name}
                    className="emp-row"
                    onClick={() => setSelectedEmployee(e)}
                    style={{
                      borderBottom: idx < filtered.length - 1 ? `1px solid ${T.border}` : 'none',
                      transition: 'background 150ms',
                      cursor: 'pointer',
                    }}
                  >
                    <td style={{ padding: '15px 20px', borderLeft: `3px solid ${cfg?.border ?? 'transparent'}` }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: '50%',
                          background: cfg?.avatarBg ?? '#f3f4f6',
                          color: cfg?.color ?? T.primary,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 700, fontSize: 13, flexShrink: 0,
                        }}>
                          {e.name.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: T.ink, fontSize: 14 }}>{e.name}</div>
                          <div style={{ fontSize: 12, color: T.muted }}>ID {e.id}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '15px 20px' }}>
                      <GradeBadge grade={e.grade} />
                    </td>
                    <td style={{ padding: '15px 20px', fontSize: 13, color: T.ink2 }}>
                      {e.speciality ?? <span style={{ color: T.muted }}>—</span>}
                    </td>
                    <td style={{ padding: '15px 20px' }}>
                      {e.ate_status === 'active' ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#22c55e', fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          <ShieldCheck size={13} /> ATE
                        </span>
                      ) : (
                        <span style={{ color: T.muted, fontSize: 10, fontWeight: 700 }}>Standard</span>
                      )}
                    </td>
                    <td style={{ padding: '15px 20px', fontSize: 12, color: T.ink2, fontFamily: mono }}>
                      {e.start_date ?? <span style={{ color: T.muted }}>—</span>}
                    </td>
                    <td style={{ padding: '15px 20px', textAlign: 'right' }}>
                      <div className="row-cta" style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em',
                        color: cfg?.color ?? T.primary,
                        opacity: 0, transform: 'translateX(4px)',
                        transition: 'opacity 180ms, transform 180ms',
                      }}>
                        Voir <ArrowRight size={12} />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState />}
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 18 }}>
            {filtered.map((e) => <EmployeeCard key={e.id ?? e.name} employee={e} onSelect={() => setSelectedEmployee(e)} />)}
          </div>
          {filtered.length === 0 && <EmptyState />}
        </>
      )}

      <style>{`
        .emp-row:hover { background: rgba(0,0,0,0.015); }
        .emp-row:hover .row-cta { opacity: 1 !important; transform: translateX(0) !important; }
        .emp-card:hover .card-cta { opacity: 1 !important; transform: translateX(0) !important; }
      `}</style>

      {selectedEmployee && (
        <EmployeeProfileModal
          employee={selectedEmployee}
          onClose={() => setSelectedEmployee(null)}
        />
      )}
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

function GradeBadge({ grade }: { grade: string }) {
  const cfg = GRADE_CONFIG[grade?.toLowerCase()]
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '3px 9px', borderRadius: 6,
      background: cfg?.avatarBg ?? T.border,
      color: cfg?.color ?? T.muted,
      border: `1px solid ${cfg?.border ?? T.border}`,
      fontSize: 10, fontWeight: 800,
      textTransform: 'uppercase', letterSpacing: '0.08em',
    }}>
      {grade}
    </span>
  )
}

function EmployeeCard({ employee: e, onSelect }: { employee: Employee; onSelect: () => void }) {
  const cfg = GRADE_CONFIG[e.grade?.toLowerCase() ?? '']
  const color = cfg?.color ?? '#6b7280'
  const avatarBg = cfg?.avatarBg ?? '#f3f4f6'
  const border = cfg?.border ?? T.border

  return (
    <div className="emp-card" onClick={onSelect} style={{
      position: 'relative', display: 'flex', flexDirection: 'column',
      background: cfg ? cfg.bg : T.surface,
      border: `1px solid ${T.border}`, borderRadius: 18,
      overflow: 'hidden', cursor: 'pointer',
      transition: 'box-shadow 250ms, border-color 250ms',
    }}>
      <div style={{
        position: 'absolute', top: -24, left: -24,
        width: 80, height: 80, borderRadius: '50%',
        background: color + '18', filter: 'blur(20px)',
        pointerEvents: 'none', zIndex: 0,
      }} />

      {e.grade && (
        <div style={{
          position: 'absolute', top: 0, right: 0,
          padding: '4px 10px',
          background: avatarBg, color, fontSize: 9, fontWeight: 900,
          letterSpacing: '0.15em', textTransform: 'uppercase',
          borderBottom: `1px solid ${border}`, borderLeft: `1px solid ${border}`,
          borderBottomLeftRadius: 10,
        }}>
          {e.grade}
        </div>
      )}

      <div style={{ padding: '18px 18px 14px', display: 'flex', flexDirection: 'column', flex: 1, gap: 0, position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14, marginTop: 4 }}>
          <div style={{
            width: 42, height: 42, borderRadius: '50%',
            background: avatarBg, color,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: 16, flexShrink: 0,
          }}>
            {e.name.charAt(0)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: serif, fontSize: 14, fontWeight: 700, color: T.ink, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {e.name}
            </div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.muted, marginTop: 3 }}>
              {e.speciality ?? 'Agent'}
            </div>
          </div>
        </div>

        <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: T.muted }}>Statut</span>
            {e.ate_status === 'active' ? (
              <span style={{ color: '#22c55e', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={11} /> ATE
              </span>
            ) : (
              <span style={{ fontSize: 10, fontWeight: 700, color: T.muted }}>Standard</span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: T.muted }}>ID</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: T.ink, fontFamily: mono }}>{e.id}</span>
          </div>
        </div>

        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
          <div className="card-cta" style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            fontSize: 9, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.12em',
            color, opacity: 0, transform: 'translateX(6px)',
            transition: 'opacity 200ms, transform 200ms',
          }}>
            Voir profil <ArrowRight size={10} />
          </div>
        </div>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div style={{ padding: '80px 20px', textAlign: 'center' }}>
      <Users size={48} style={{ color: T.muted, opacity: 0.2, margin: '0 auto 16px' }} />
      <h3 style={{ fontFamily: serif, fontSize: 22, color: T.muted, margin: 0 }}>Aucun agent trouvé</h3>
      <p style={{ color: T.muted, fontSize: 14, marginTop: 8 }}>Essayez d'ajuster vos filtres.</p>
    </div>
  )
}

import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../store/auth'
import { api } from '../api/client'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Badge } from '@hify/ui'

interface Employee {
  id: number | null
  name: string
  speciality: string | null
  grade: 'cadre' | 'maitrise' | 'execution'
  department_id: number | null
  budget_profile_id: number | null
  ate_status: string
  is_active: boolean
  start_date: string | null
}

interface Department {
  id: number | null
  name: string
}

const GRADE_LABELS: Record<string, string> = {
  cadre: 'Cadre',
  maitrise: 'Maîtrise',
  execution: 'Exécution',
}

export default function EmployeesPage() {
  const user = useAuthStore((s) => s.user)

  const { data: employees = [], isLoading: loadingEmp } = useQuery<Employee[]>({
    queryKey: ['my-employees'],
    queryFn: () => api.myEmployees(),
  })

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => api.departments(),
  })

  const deptName = departments.find((d) => d.id === user?.department_id)?.name ?? 'Your Department'

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-heading)]">{deptName}</h2>
        <p className="text-sm text-[var(--text-muted)]">{employees.length} employee{employees.length !== 1 ? 's' : ''}</p>
      </div>

      {loadingEmp ? (
        <p className="text-sm text-[var(--text-muted)]">Loading…</p>
      ) : employees.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">No employees found for this department.</p>
      ) : (
        <div className="rounded-md border border-[var(--border)] overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Speciality</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Start date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.map((emp) => (
                <TableRow key={emp.id ?? emp.name}>
                  <TableCell className="font-medium">{emp.name}</TableCell>
                  <TableCell>{emp.speciality ?? <span className="text-[var(--text-muted2)]">—</span>}</TableCell>
                  <TableCell>
                    <Badge variant={emp.grade === 'cadre' ? 'primary' : emp.grade === 'maitrise' ? 'info' : 'neutral'}>
                      {GRADE_LABELS[emp.grade] ?? emp.grade}
                    </Badge>
                  </TableCell>
                  <TableCell>{emp.start_date ?? <span className="text-[var(--text-muted2)]">—</span>}</TableCell>
                  <TableCell>
                    <Badge variant={emp.is_active ? 'success' : 'neutral'}>
                      {emp.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

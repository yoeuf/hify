import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../store/auth'
import { api } from '../api/client'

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
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">{deptName}</h2>
          <p className="page-sub">{employees.length} employee{employees.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {loadingEmp ? (
        <p className="loading-text">Loading…</p>
      ) : employees.length === 0 ? (
        <p className="empty-text">No employees found for this department.</p>
      ) : (
        <div className="table-wrap">
          <table className="emp-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Speciality</th>
                <th>Grade</th>
                <th>Start date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td className="td-name">{emp.name}</td>
                  <td>{emp.speciality ?? <span className="na">—</span>}</td>
                  <td>
                    <span className={`badge badge-${emp.grade}`}>
                      {GRADE_LABELS[emp.grade] ?? emp.grade}
                    </span>
                  </td>
                  <td>{emp.start_date ?? <span className="na">—</span>}</td>
                  <td>
                    <span className={`badge ${emp.is_active ? 'badge-active' : 'badge-inactive'}`}>
                      {emp.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

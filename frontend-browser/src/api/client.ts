import { useAuthStore } from '../store/auth'

async function request(path: string, options: RequestInit = {}, token?: string) {
  const t = token ?? useAuthStore.getState().token
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
      ...options.headers,
    },
  })
  if (!res.ok) {
    if (res.status === 401) useAuthStore.getState().logout()
    throw new Error(String(res.status))
  }
  return res.json()
}

export const api = {
  login: (username: string, password: string) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: (token?: string) => request('/api/auth/me', {}, token),
  myEmployees: () => request('/api/my/employees'),
  myTrainingAssignments: () => request('/api/my/training-assignments'),
  myTrainingHistories: () => request('/api/my/training-histories'),
  departments: () => request('/api/departments'),
  trainings: () => request('/api/trainings'),
  years: () => request('/api/years'),
}

import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/auth'
import { api } from './api/client'
import LoginPage from './pages/LoginPage'
import EmployeesPage from './pages/EmployeesPage'
import FormationsPage from './pages/FormationsPage'
import Layout from './components/Layout'
import { ToastContainer } from '@hify/ui'

const POLL_MS = 30_000

function ProtectedLayout() {
  const { token, logout } = useAuthStore()

  useEffect(() => {
    if (!token) return

    const check = async () => {
      try {
        const user = await api.me()
        if (!user.is_active) logout()
      } catch {
        // 401 already triggers logout() inside api client
      }
    }

    check()
    const id = setInterval(check, POLL_MS)
    return () => clearInterval(id)
  }, [token, logout])

  if (!token) return <Navigate to="/login" replace />
  return <Layout />
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedLayout />}>
          <Route index element={<Navigate to="/employees" replace />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/formations" element={<FormationsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer />
    </>
  )
}

import { Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/auth'

export default function Layout() {
  const { user, logout } = useAuthStore()

  return (
    <div className="app-shell">
      <header className="topbar">
        <span className="topbar-brand">Hify</span>
        <div className="topbar-right">
          <span className="topbar-user">{user?.username}</span>
          <button className="btn-ghost" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}

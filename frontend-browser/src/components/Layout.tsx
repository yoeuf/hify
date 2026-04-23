import { Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
import { Button } from '@hify/ui'

export default function Layout() {
  const { user, logout } = useAuthStore()

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 bg-[var(--surface)] border-b border-[var(--border)] shadow-sm">
        <div className="flex items-center gap-4">
          <span className="font-heading font-semibold text-xl tracking-tight text-[var(--text-heading)]">Hify</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-[var(--text-secondary)]">{user?.username}</span>
          <Button variant="ghost" onClick={logout}>
            Sign out
          </Button>
        </div>
      </header>
      <main className="flex-1 p-6 transition-all duration-300">
        <div className="bg-[var(--surface)] rounded-lg p-6 shadow-sm min-h-[200px]">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

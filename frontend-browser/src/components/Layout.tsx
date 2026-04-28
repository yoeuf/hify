import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
import { Users, BookOpen, LogOut } from 'lucide-react'
import { mono } from '../lib/tokens'

const NAV_ITEMS = [
  { to: '/employees', label: 'Personnel',  icon: <Users   size={14} /> },
  { to: '/formations', label: 'Formations', icon: <BookOpen size={14} /> },
]

export default function Layout() {
  const { user, logout } = useAuthStore()
  const location = useLocation()

  const initials = user?.username
    ? user.username.slice(0, 2).toUpperCase()
    : '??'

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
      <header style={{
        position: 'sticky', top: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 32px', height: 56,
        background: 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        boxShadow: '0 1px 0 rgba(0,0,0,0.04)',
      }}>
        {/* ── left: brand + nav ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
          {/* wordmark */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src="/air-algerie-logo.svg"
              alt="Air Algérie"
              style={{ height: 24, width: 'auto', objectFit: 'contain' }}
              onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
            />
            <span style={{
              fontFamily: mono, fontSize: 13, fontWeight: 800,
              letterSpacing: '0.22em', textTransform: 'uppercase',
              color: 'var(--text-primary)',
            }}>
              Hify
            </span>
          </div>

          {/* divider */}
          <div style={{ width: 1, height: 18, background: 'var(--border)', flexShrink: 0 }} />

          {/* nav pills */}
          <nav style={{ display: 'flex', gap: 2 }}>
            {NAV_ITEMS.map(({ to, label, icon }) => {
              const isActive = location.pathname.startsWith(to)
              return (
                <NavLink
                  key={to}
                  to={to}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 7,
                    padding: '6px 13px', borderRadius: 8,
                    fontSize: 13, fontWeight: isActive ? 700 : 500,
                    textDecoration: 'none',
                    color: isActive ? 'var(--primary)' : 'var(--text-muted)',
                    background: isActive ? 'rgba(228,36,28,0.07)' : 'transparent',
                    border: `1px solid ${isActive ? 'rgba(228,36,28,0.15)' : 'transparent'}`,
                    transition: 'all 160ms',
                  }}
                  onMouseEnter={e => {
                    if (!isActive) {
                      const el = e.currentTarget as HTMLElement
                      el.style.color = 'var(--text-primary)'
                      el.style.background = 'rgba(0,0,0,0.03)'
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isActive) {
                      const el = e.currentTarget as HTMLElement
                      el.style.color = 'var(--text-muted)'
                      el.style.background = 'transparent'
                    }
                  }}
                >
                  {icon}
                  {label}
                </NavLink>
              )
            })}
          </nav>
        </div>

        {/* ── right: user + logout ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* user chip */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 9,
            padding: '5px 12px 5px 6px',
            borderRadius: 999,
            background: 'var(--bg-primary)',
            border: '1px solid var(--border)',
          }}>
            {/* avatar */}
            <div style={{
              width: 26, height: 26, borderRadius: '50%',
              background: 'var(--primary)',
              color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: mono, fontSize: 9, fontWeight: 900,
              letterSpacing: '0.05em', flexShrink: 0,
            }}>
              {initials}
            </div>
            <span style={{
              fontSize: 12, fontWeight: 600,
              color: 'var(--text-secondary)',
              maxWidth: 120, overflow: 'hidden',
              textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {user?.username}
            </span>
          </div>

          {/* logout */}
          <button
            onClick={logout}
            title="Déconnexion"
            style={{
              width: 34, height: 34, borderRadius: 9,
              border: '1px solid var(--border)',
              background: 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', color: 'var(--text-muted)',
              transition: 'all 160ms',
            }}
            onMouseEnter={e => {
              const el = e.currentTarget
              el.style.background = '#fef2f2'
              el.style.borderColor = '#fecaca'
              el.style.color = '#ef4444'
            }}
            onMouseLeave={e => {
              const el = e.currentTarget
              el.style.background = 'transparent'
              el.style.borderColor = 'var(--border)'
              el.style.color = 'var(--text-muted)'
            }}
          >
            <LogOut size={14} />
          </button>
        </div>
      </header>

      <main style={{ flex: 1, padding: '32px 32px' }}>
        <Outlet />
      </main>
    </div>
  )
}

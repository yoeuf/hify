import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
import { api } from '../api/client'
import LoginGlobe from '../components/LoginGlobe'
import { Input, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@hify/ui'
import { PlaneButton } from '../components/CollectionButtons'
import { T } from '../lib/tokens'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const login = useAuthStore((s) => s.login)
  const navigate = useNavigate()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { token } = await api.login(username, password)
      const user = await api.me(token)
      login(token, user)
      navigate('/', { replace: true })
    } catch {
      setError('Invalid username or password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 flex z-50">
      <div className="relative hidden lg:flex flex-col flex-1 bg-[#1c1a18] p-10 overflow-hidden justify-start">
        <div className="absolute top-1/2 right-0 translate-x-1/2 -translate-y-1/2 pointer-events-none select-none">
          <LoginGlobe size={620} />
        </div>
        <div className="relative z-10 flex flex-col gap-1 mt-2">
          <span className="font-heading text-6xl font-bold tracking-[6px] text-white/90">HIFY</span>
          <span className="text-lg text-white/50 tracking-wider font-medium mt-2">Automate. Improve. Manage.</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center bg-[var(--bg-primary)] p-12">
        <Card className="w-full max-w-[380px] border-none shadow-none bg-transparent">
          <form onSubmit={handleSubmit}>
            <CardHeader className="space-y-4 flex flex-col items-center mb-2">
              <img src="/air-algerie-logo.svg" alt="Air Algérie" className="h-14 w-auto object-contain" />
              <div className="text-center w-full">
                <CardTitle className="text-2xl tracking-tight">Sign in</CardTitle>
                <CardDescription className="mt-1">
                  Welcome back to Hify
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {error && (
                <div className="bg-[var(--danger-bg)] border border-[var(--danger)]/20 rounded-md p-3 text-sm text-[var(--danger)]">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <label htmlFor="username" className="text-sm font-medium leading-none text-[var(--text-primary)]">Username</label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e: any) => setUsername(e.target.value)}
                  required
                  autoFocus
                  autoComplete="username"
                  placeholder="Enter your username"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium leading-none text-[var(--text-primary)]">Password</label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e: any) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                />
              </div>
            </CardContent>
            <CardFooter>
              <PlaneButton 
                type="submit" 
                variant="ghost"
                size="sm"
                label={loading ? "Authenticating…" : "Unlock Dashboard"}
                disabled={loading}
                style={{ width: '100%', height: 42, borderRadius: 10, fontSize: 14, fontWeight: 700 }}
                accent={T.primary}
              />
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  )
}

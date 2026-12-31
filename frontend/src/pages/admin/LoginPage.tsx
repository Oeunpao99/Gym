import { useState } from 'react'
import { isAxiosError } from 'axios'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { Barbell } from '../../components/Barbell'
import { Brand } from '../../components/Brand'

// Only shown while developing, never on the live site.
const DEMO_ACCOUNTS = import.meta.env.DEV
  ? [{ username: 'manager', password: 'manager123', label: 'Management' }]
  : []

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    const redirectTo = (location.state as { from?: string })?.from || '/dashboard'
    return <Navigate to={redirectTo} replace />
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await login(username, password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const rejected = isAxiosError(err) && err.response?.status === 401
      setError(rejected ? 'Invalid login' : 'Cannot reach the server. Please try again in a moment.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-[1.15fr_1fr] max-desk:grid-cols-[1fr] max-desk:grid-rows-[auto_1fr]">
      <div className="relative flex flex-col overflow-hidden border-r border-line bg-frame px-12 py-10 max-desk:p-6">
        <Brand />
        <p className="mt-[clamp(32px,9vh,96px)] text-[clamp(38px,5vw,76px)] leading-[1.02] font-semibold tracking-[-0.04em] max-desk:mt-7">
          Members in.
          <br />
          Bars loaded.
        </p>
        <Barbell className="mt-auto -ml-12 w-[min(88%,620px)] pt-8 mb-0 max-desk:-ml-6 max-desk:w-55 max-desk:pt-5" />
      </div>
      <div className="flex items-center justify-center bg-surface px-6 py-10 max-desk:items-start">
        <div className="w-full max-w-90">
          <h1>Sign in</h1>
          <p className="page-subtitle">Check-ins, packages and trainers.</p>
          <form className="mt-7 mb-6 flex flex-col gap-4.5" onSubmit={handleSubmit}>
            <label className="flex flex-col gap-1.5 font-medium">
              Username
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username" />
            </label>
            <label className="flex flex-col gap-1.5 font-medium">
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </label>
            {error && <p className="error-text my-0">{error}</p>}
            <button type="submit" className="primary px-4 py-3 text-[14.5px]" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
          {DEMO_ACCOUNTS.length > 0 && (
            <div className="border-t border-line pt-4">
              <p className="mb-1.5 text-muted">Demo account:</p>
              <ul>
                {DEMO_ACCOUNTS.map((acc) => (
                  <li key={acc.username}>
                    {acc.label}: <code>{acc.username}</code> / <code>{acc.password}</code>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

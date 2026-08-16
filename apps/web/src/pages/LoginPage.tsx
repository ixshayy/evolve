import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export function LoginPage() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    setError('')
    try {
      await login(email, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthLayout>
      <form onSubmit={onSubmit} className="animate-rise space-y-4">
        <h1 className="font-display text-3xl text-evolve-900">Welcome back</h1>
        <p className="text-sm text-evolve-600">Continue evolving your habits.</p>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <label className="block text-sm">
          <span className="mb-1 block text-evolve-700">Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-evolve-200 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-evolve-400"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-evolve-700">Password</span>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-evolve-200 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-evolve-400"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-evolve-700 py-2.5 text-white hover:bg-evolve-800 disabled:opacity-60"
        >
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="text-center text-sm text-evolve-600">
          New here?{' '}
          <Link to="/register" className="font-medium text-evolve-800 underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_top_left,_#d7e8de_0%,_#f6f1e8_45%,_#e7dcc8_100%)]">
      <div className="pointer-events-none absolute -right-20 top-10 h-72 w-72 rounded-full bg-evolve-300/30 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 rounded-full bg-evolve-500/10 blur-3xl" />
      <div className="mx-auto grid min-h-screen max-w-5xl items-center gap-10 px-4 py-10 lg:grid-cols-2">
        <div className="animate-rise">
          <p className="font-display text-5xl tracking-tight text-evolve-900 sm:text-6xl">EVOLVE</p>
          <p className="mt-3 max-w-md text-lg text-evolve-700">
            Track habits. Get better ones. Weekly recommendations help you intensify, simplify, or expand with intention.
          </p>
        </div>
        <div className="rounded-3xl border border-evolve-200/80 bg-white/75 p-6 shadow-lg backdrop-blur sm:p-8">
          {children}
        </div>
      </div>
    </div>
  )
}

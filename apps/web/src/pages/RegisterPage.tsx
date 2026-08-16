import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { AuthLayout } from './LoginPage'

export function RegisterPage() {
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    setError('')
    try {
      await register(email, password, name || undefined)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthLayout>
      <form onSubmit={onSubmit} className="animate-rise space-y-4">
        <h1 className="font-display text-3xl text-evolve-900">Start evolving</h1>
        <p className="text-sm text-evolve-600">Create your account and pick starter habits.</p>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <label className="block text-sm">
          <span className="mb-1 block text-evolve-700">Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-evolve-200 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-evolve-400"
          />
        </label>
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
          {pending ? 'Creating…' : 'Create account'}
        </button>
        <p className="text-center text-sm text-evolve-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-evolve-800 underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}

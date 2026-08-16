import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type User } from '../lib/api'
import { useAuth } from '../lib/auth'

const CATEGORIES = [
  { id: 'health', label: 'Health', blurb: 'Movement, hydration, body care' },
  { id: 'mind', label: 'Mind', blurb: 'Meditation, reading, reflection' },
  { id: 'sleep', label: 'Sleep', blurb: 'Wind-down and consistent rest' },
  { id: 'focus', label: 'Focus', blurb: 'Deep work and planning' },
]

export function OnboardingPage() {
  const { token, setUser, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [selected, setSelected] = useState<string[]>(['health', 'mind'])
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev,
    )
  }

  async function finish() {
    if (selected.length === 0) {
      setError('Pick at least one category')
      return
    }
    setPending(true)
    setError('')
    try {
      const user = await api<User>(
        '/users/onboarding',
        { method: 'POST', body: JSON.stringify({ categories: selected }) },
        token,
      )
      setUser(user)
      await refreshUser()
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Onboarding failed')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#e8f0eb_0%,_#f6f1e8_60%)] px-4 py-12">
      <div className="mx-auto max-w-2xl animate-rise">
        <p className="font-display text-4xl text-evolve-900">EVOLVE</p>
        <h1 className="mt-4 font-display text-3xl text-evolve-800">Choose your starting lanes</h1>
        <p className="mt-2 text-evolve-600">
          We&apos;ll seed 3–5 starter habits. You can edit them anytime — weekly reviews will suggest what to intensify next.
        </p>
        {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {CATEGORIES.map((c) => {
            const on = selected.includes(c.id)
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggle(c.id)}
                className={`rounded-2xl border p-4 text-left transition ${
                  on
                    ? 'border-evolve-600 bg-evolve-700 text-white shadow-md'
                    : 'border-evolve-200 bg-white/80 text-evolve-800 hover:border-evolve-400'
                }`}
              >
                <p className="font-medium">{c.label}</p>
                <p className={`mt-1 text-sm ${on ? 'text-evolve-100' : 'text-evolve-600'}`}>
                  {c.blurb}
                </p>
              </button>
            )
          })}
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={() => void finish()}
          className="mt-8 rounded-xl bg-evolve-700 px-5 py-2.5 text-white hover:bg-evolve-800 disabled:opacity-60"
        >
          {pending ? 'Setting up…' : 'Start tracking'}
        </button>
      </div>
    </div>
  )
}

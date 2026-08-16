import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api, type User } from '../lib/api'
import { useAuth } from '../lib/auth'

export function SettingsPage() {
  const { token, user, setUser } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const [timezone, setTimezone] = useState(
    user?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
  )
  const [message, setMessage] = useState('')

  const save = useMutation({
    mutationFn: () =>
      api<User>(
        '/users/me',
        { method: 'PATCH', body: JSON.stringify({ name, timezone }) },
        token,
      ),
    onSuccess: (updated) => {
      setUser(updated)
      setMessage('Saved')
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'Save failed'),
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setMessage('')
    save.mutate()
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="font-display text-3xl text-evolve-900">Settings</h1>
        <p className="mt-1 text-evolve-600">Profile and preferences.</p>
      </div>
      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-2xl border border-evolve-200 bg-white/70 p-5"
      >
        <label className="block text-sm">
          <span className="mb-1 block text-evolve-700">Email</span>
          <input
            value={user?.email ?? ''}
            disabled
            className="w-full rounded-xl border border-evolve-100 bg-evolve-50 px-3 py-2 text-evolve-600"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-evolve-700">Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-evolve-200 px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-evolve-700">Timezone</span>
          <input
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full rounded-xl border border-evolve-200 px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={save.isPending}
          className="rounded-xl bg-evolve-700 px-4 py-2 text-white hover:bg-evolve-800"
        >
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
        {message ? <p className="text-sm text-evolve-600">{message}</p> : null}
      </form>
    </div>
  )
}

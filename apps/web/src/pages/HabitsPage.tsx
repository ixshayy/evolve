import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Habit } from '../lib/api'
import { useAuth } from '../lib/auth'

export function HabitsPage() {
  const { token } = useAuth()
  const qc = useQueryClient()
  const [name, setName] = useState('')
  const [category, setCategory] = useState('health')
  const [targetPerWeek, setTargetPerWeek] = useState(5)
  const [showForm, setShowForm] = useState(false)

  const habitsQuery = useQuery({
    queryKey: ['habits'],
    queryFn: () => api<Habit[]>('/habits?active=true', {}, token),
  })

  const create = useMutation({
    mutationFn: () =>
      api<Habit>(
        '/habits',
        {
          method: 'POST',
          body: JSON.stringify({ name, category, targetPerWeek, frequency: 'DAILY' }),
        },
        token,
      ),
    onSuccess: () => {
      setName('')
      setShowForm(false)
      void qc.invalidateQueries({ queryKey: ['habits'] })
      void qc.invalidateQueries({ queryKey: ['today'] })
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) => api(`/habits/${id}`, { method: 'DELETE' }, token),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['habits'] })
      void qc.invalidateQueries({ queryKey: ['today'] })
    },
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    create.mutate()
  }

  const habits = habitsQuery.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-evolve-900">Habits</h1>
          <p className="mt-1 text-evolve-600">Manage what you track. Keep the list lean.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="rounded-xl bg-evolve-700 px-4 py-2 text-sm text-white hover:bg-evolve-800"
        >
          {showForm ? 'Cancel' : 'Add habit'}
        </button>
      </div>

      {showForm ? (
        <form
          onSubmit={onSubmit}
          className="animate-rise grid gap-3 rounded-2xl border border-evolve-200 bg-white/80 p-4 sm:grid-cols-4"
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Habit name"
            className="rounded-xl border border-evolve-200 px-3 py-2 sm:col-span-2"
            required
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-evolve-200 px-3 py-2"
          >
            <option value="health">Health</option>
            <option value="mind">Mind</option>
            <option value="sleep">Sleep</option>
            <option value="focus">Focus</option>
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={7}
              value={targetPerWeek}
              onChange={(e) => setTargetPerWeek(Number(e.target.value))}
              className="w-full rounded-xl border border-evolve-200 px-3 py-2"
            />
            <button
              type="submit"
              disabled={create.isPending}
              className="rounded-xl bg-evolve-700 px-4 text-white"
            >
              Save
            </button>
          </div>
        </form>
      ) : null}

      <div className="space-y-3">
        {habits.map((h) => (
          <div
            key={h.id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-evolve-200/70 bg-white/70 p-4"
          >
            <div>
              <p className="font-medium text-ink">{h.name}</p>
              <p className="text-xs text-evolve-600">
                {h.category} · {h.targetPerWeek}×/week
                {h.targetValue != null
                  ? ` · ${h.targetValue}${h.unit ? ` ${h.unit}` : ''}`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => remove.mutate(h.id)}
              className="text-sm text-evolve-500 hover:text-red-700"
            >
              Pause
            </button>
          </div>
        ))}
        {habits.length === 0 && !habitsQuery.isLoading ? (
          <p className="text-evolve-600">No active habits yet.</p>
        ) : null}
      </div>
    </div>
  )
}

import { useQueries, useQuery } from '@tanstack/react-query'
import { api, type Habit, type HabitStats } from '../lib/api'
import { useAuth } from '../lib/auth'
import { HabitRow } from '../components/HabitRow'

export function TodayPage() {
  const { token } = useAuth()

  const todayQuery = useQuery({
    queryKey: ['today'],
    queryFn: () => api<Habit[]>('/habits/today', {}, token),
  })

  const habits = todayQuery.data ?? []
  const statsQueries = useQueries({
    queries: habits.map((h) => ({
      queryKey: ['stats', h.id],
      queryFn: () => api<HabitStats>(`/habits/${h.id}/stats`, {}, token),
      enabled: !!token,
    })),
  })

  const doneCount = habits.filter((h) => h.todayStatus === 'DONE').length

  return (
    <div className="space-y-6">
      <section className="animate-rise">
        <h1 className="font-display text-3xl text-evolve-900">Today</h1>
        <p className="mt-1 text-evolve-600">
          {habits.length === 0
            ? 'No active habits yet — add some from Habits.'
            : `${doneCount} of ${habits.length} complete`}
        </p>
      </section>

      {todayQuery.isLoading ? (
        <p className="text-evolve-600">Loading habits…</p>
      ) : habits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-evolve-300 bg-white/50 p-8 text-center">
          <p className="font-display text-2xl text-evolve-800">EVOLVE</p>
          <p className="mt-2 text-evolve-600">Your daily canvas is empty. Add a habit to begin.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {habits.map((habit, i) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              consistency={statsQueries[i]?.data?.consistency7}
              streak={statsQueries[i]?.data?.streak}
            />
          ))}
        </div>
      )}
    </div>
  )
}

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Habit } from '../lib/api'
import { useAuth } from '../lib/auth'
import { ConsistencyRing } from './ConsistencyRing'

type Props = {
  habit: Habit
  consistency?: number
  streak?: number
}

export function HabitRow({ habit, consistency, streak }: Props) {
  const { token } = useAuth()
  const qc = useQueryClient()

  const checkIn = useMutation({
    mutationFn: (status: 'DONE' | 'SKIPPED') =>
      api(`/habits/${habit.id}/check-ins`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      }, token),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['today'] })
      void qc.invalidateQueries({ queryKey: ['habits'] })
      void qc.invalidateQueries({ queryKey: ['review'] })
    },
  })

  const done = habit.todayStatus === 'DONE'
  const skipped = habit.todayStatus === 'SKIPPED'

  return (
    <div
      className={`animate-rise flex items-center gap-4 rounded-2xl border border-evolve-200/70 bg-white/70 p-4 shadow-sm backdrop-blur transition ${
        done ? 'ring-1 ring-evolve-400' : ''
      }`}
    >
      <button
        type="button"
        aria-label={done ? 'Completed' : 'Mark done'}
        onClick={() => checkIn.mutate(done ? 'SKIPPED' : 'DONE')}
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 transition ${
          done
            ? 'animate-check-pop animate-pulse-ring border-evolve-600 bg-evolve-600 text-white'
            : 'border-evolve-300 bg-white text-transparent hover:border-evolve-500'
        }`}
      >
        ✓
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-ink">{habit.name}</p>
        <p className="text-xs text-evolve-600">
          {habit.category ? `${habit.category} · ` : ''}
          {habit.targetPerWeek}×/week
          {habit.targetValue != null
            ? ` · ${habit.targetValue}${habit.unit ? ` ${habit.unit}` : ''}`
            : ''}
          {streak != null ? ` · ${streak} day streak` : ''}
        </p>
      </div>

      {consistency != null ? <ConsistencyRing value={consistency} /> : null}

      <button
        type="button"
        onClick={() => checkIn.mutate('SKIPPED')}
        className={`rounded-lg px-2 py-1 text-xs ${
          skipped ? 'bg-evolve-100 text-evolve-800' : 'text-evolve-500 hover:bg-evolve-50'
        }`}
      >
        Skip
      </button>
    </div>
  )
}

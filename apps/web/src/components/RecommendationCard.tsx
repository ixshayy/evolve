import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Recommendation } from '../lib/api'
import { useAuth } from '../lib/auth'

const typeStyles: Record<Recommendation['type'], string> = {
  INTENSIFY: 'border-evolve-400 bg-evolve-50',
  STABILIZE: 'border-evolve-200 bg-white/80',
  SIMPLIFY: 'border-amber-300 bg-amber-50/70',
  EXPAND: 'border-teal-300 bg-teal-50/70',
  PRUNE: 'border-stone-300 bg-stone-50',
}

export function RecommendationCard({ recommendation }: { recommendation: Recommendation }) {
  const { token } = useAuth()
  const qc = useQueryClient()
  const resolved = recommendation.status !== 'PENDING' && recommendation.status !== 'SNOOZED'

  const act = useMutation({
    mutationFn: (action: 'accept' | 'dismiss' | 'snooze') =>
      api(`/recommendations/${recommendation.id}/${action}`, { method: 'POST' }, token),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['recommendations'] })
      void qc.invalidateQueries({ queryKey: ['review'] })
      void qc.invalidateQueries({ queryKey: ['habits'] })
      void qc.invalidateQueries({ queryKey: ['today'] })
    },
  })

  return (
    <article
      className={`animate-rise rounded-2xl border p-4 shadow-sm ${typeStyles[recommendation.type]} ${
        resolved ? 'opacity-60' : ''
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-evolve-600">
          {recommendation.type.toLowerCase()}
        </span>
        <span className="text-[11px] text-evolve-500">{recommendation.status.toLowerCase()}</span>
      </div>
      <h3 className="font-display text-lg text-evolve-900">{recommendation.title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-evolve-700">{recommendation.description}</p>
      {!resolved ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={act.isPending}
            onClick={() => act.mutate('accept')}
            className="rounded-lg bg-evolve-700 px-3 py-1.5 text-sm text-white hover:bg-evolve-800"
          >
            Accept
          </button>
          <button
            type="button"
            disabled={act.isPending}
            onClick={() => act.mutate('snooze')}
            className="rounded-lg bg-white px-3 py-1.5 text-sm text-evolve-700 ring-1 ring-evolve-200 hover:bg-evolve-50"
          >
            Snooze
          </button>
          <button
            type="button"
            disabled={act.isPending}
            onClick={() => act.mutate('dismiss')}
            className="rounded-lg px-3 py-1.5 text-sm text-evolve-500 hover:bg-white/60"
          >
            Dismiss
          </button>
        </div>
      ) : null}
    </article>
  )
}

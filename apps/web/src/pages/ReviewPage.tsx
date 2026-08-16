import { useQuery } from '@tanstack/react-query'
import { api, type Recommendation, type WeeklyReview } from '../lib/api'
import { useAuth } from '../lib/auth'
import { RecommendationCard } from '../components/RecommendationCard'
import { ConsistencyRing } from '../components/ConsistencyRing'

export function ReviewPage() {
  const { token } = useAuth()

  const reviewQuery = useQuery({
    queryKey: ['review'],
    queryFn: () => api<WeeklyReview>('/reviews/weekly', {}, token),
  })

  const recsQuery = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => api<Recommendation[]>('/recommendations/current', {}, token),
  })

  const review = reviewQuery.data
  const recommendations = recsQuery.data ?? review?.recommendations ?? []

  return (
    <div className="space-y-8">
      <section>
        <h1 className="font-display text-3xl text-evolve-900">Weekly review</h1>
        <p className="mt-1 text-evolve-600">
          Reflect on consistency, then evolve with this week&apos;s recommendation pack.
        </p>
      </section>

      {reviewQuery.isLoading || !review ? (
        <p className="text-evolve-600">Loading review…</p>
      ) : (
        <>
          <section className="animate-rise flex flex-wrap items-center gap-6 rounded-2xl border border-evolve-200 bg-white/70 p-5">
            <ConsistencyRing value={review.overallConsistency} size={72} />
            <div>
              <p className="text-sm uppercase tracking-wide text-evolve-500">Overall consistency</p>
              <p className="font-display text-3xl text-evolve-900">{review.overallConsistency}%</p>
              <p className="text-sm text-evolve-600">
                {new Date(review.periodStart).toLocaleDateString()} –{' '}
                {new Date(review.periodEnd).toLocaleDateString()}
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl text-evolve-800">Habit breakdown</h2>
            {review.habits.map((h) => (
              <div
                key={h.habit.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-evolve-100 bg-white/60 px-4 py-3"
              >
                <div>
                  <p className="font-medium">{h.habit.name}</p>
                  <p className="text-xs text-evolve-600">
                    {h.done}/{h.habit.targetPerWeek} done · streak {h.streak}
                  </p>
                </div>
                <ConsistencyRing value={h.consistency7} />
              </div>
            ))}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl text-evolve-800">Recommendation pack</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {recommendations.map((r) => (
                <RecommendationCard key={r.id} recommendation={r} />
              ))}
              {recommendations.length === 0 ? (
                <p className="text-evolve-600">No recommendations yet — check back after a few check-ins.</p>
              ) : null}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

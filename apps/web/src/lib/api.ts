export type User = {
  id: string
  email: string
  name: string | null
  onboarded: boolean
  timezone?: string
  weekStartsOn?: string
}

export type Habit = {
  id: string
  name: string
  category: string | null
  frequency: 'DAILY' | 'WEEKLY'
  targetPerWeek: number
  targetValue: number | null
  unit: string | null
  active: boolean
  todayStatus?: 'DONE' | 'SKIPPED' | 'MISSED' | null
}

export type HabitStats = {
  habitId: string
  streak: number
  consistency7: number
  consistency30: number
  doneLast7: number
  doneLast30: number
}

export type Recommendation = {
  id: string
  type: 'INTENSIFY' | 'STABILIZE' | 'SIMPLIFY' | 'EXPAND' | 'PRUNE'
  status: 'PENDING' | 'ACCEPTED' | 'DISMISSED' | 'SNOOZED'
  title: string
  description: string
  payload: Record<string, unknown>
  habit?: { id: string; name: string; category: string | null } | null
}

export type WeeklyReview = {
  periodStart: string
  periodEnd: string
  overallConsistency: number
  habits: {
    habit: { id: string; name: string; category: string | null; targetPerWeek: number }
    done: number
    skipped: number
    streak: number
    consistency7: number
  }[]
  recommendations: Recommendation[]
}

const API_BASE = '/api'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  if (!res.ok) {
    let message = 'Request failed'
    try {
      const body = await res.json()
      message = body.message ?? message
      if (Array.isArray(message)) message = message.join(', ')
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, message)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

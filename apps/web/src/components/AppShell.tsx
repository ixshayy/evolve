import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'

const links = [
  { to: '/', label: 'Today' },
  { to: '/habits', label: 'Habits' },
  { to: '/review', label: 'Review' },
  { to: '/settings', label: 'Settings' },
]

export function AppShell() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#e8f0eb_0%,_#f6f1e8_55%,_#efe6d8_100%)]">
      <header className="border-b border-evolve-200/60 bg-sand/70 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <div>
            <p className="font-display text-2xl tracking-tight text-evolve-800">EVOLVE</p>
            <p className="text-xs text-evolve-600">Track habits. Get better ones.</p>
          </div>
          <nav className="flex flex-wrap items-center gap-1 sm:gap-2">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm transition ${
                    isActive
                      ? 'bg-evolve-700 text-white'
                      : 'text-evolve-800 hover:bg-evolve-100'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={logout}
              className="ml-1 rounded-lg px-3 py-1.5 text-sm text-evolve-600 hover:bg-evolve-100"
            >
              Log out
            </button>
          </nav>
        </div>
        {user?.name || user?.email ? (
          <div className="mx-auto max-w-5xl px-4 pb-3 text-sm text-evolve-600">
            Welcome back{user.name ? `, ${user.name}` : ''}
          </div>
        ) : null}
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}

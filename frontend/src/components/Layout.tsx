import { NavLink, Outlet } from 'react-router-dom'
import { DEMO_USERS, useSession, type Role } from '../lib/session'

const NAV: { to: string; label: string; roles: Role[] }[] = [
  { to: '/vendors', label: 'Vendors', roles: ['CLIENT', 'PLANNER', 'VENDOR', 'ADMIN'] },
  { to: '/events', label: 'Events', roles: ['CLIENT', 'PLANNER'] },
  { to: '/vendor/profile', label: 'My business', roles: ['VENDOR'] },
  { to: '/bookings', label: 'Bookings', roles: ['VENDOR'] },
  { to: '/payments', label: 'Payments', roles: ['CLIENT', 'ADMIN'] },
  { to: '/admin/vendors', label: 'Review', roles: ['ADMIN'] },
  { to: '/notifications', label: 'Inbox', roles: ['CLIENT', 'PLANNER', 'VENDOR', 'ADMIN'] },
]

export function Layout() {
  const { user, setUser } = useSession()
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-5 py-4">
          <NavLink to="/" className="flex items-center gap-3">
            <span className="size-3 bg-signal" />
            <span className="font-dot text-2xl font-extrabold uppercase tracking-widest">EventLink</span>
          </NavLink>

          <nav className="order-last flex w-full gap-1 overflow-x-auto md:order-none md:w-auto md:flex-1">
            {NAV.filter((n) => n.roles.includes(user.role)).map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `whitespace-nowrap border-b-2 px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                    isActive ? 'border-signal text-ink' : 'border-transparent text-mute hover:text-ink'
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>

          {/* Stand-in for login: the services only read the x-user-id / x-user-role headers. */}
          <label className="ml-auto flex items-center gap-2 md:ml-0">
            <span className="label">Acting as</span>
            <select
              className="field w-auto py-1.5 text-xs uppercase"
              value={user.id}
              onChange={(e) => setUser(DEMO_USERS.find((u) => u.id === e.target.value)!)}
            >
              {DEMO_USERS.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {/* key: re-mount pages on role change so they refetch as the new user. */}
      <main key={user.id} className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl justify-between px-5 py-4">
          <span className="label">EventLink LK / Microservices</span>
          <span className="label">{user.role} · {user.id.slice(-4)}</span>
        </div>
      </footer>
    </div>
  )
}

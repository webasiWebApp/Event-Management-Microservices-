import { useEffect, useState } from 'react'
import { api, type Service } from '../lib/api'
import { useSession } from '../lib/session'
import { PageHeader, Panel, Status } from '../components/ui'

const SERVICES: { name: Service; port: number }[] = [
  { name: 'vendor', port: 3001 },
  { name: 'booking', port: 3002 },
  { name: 'payment', port: 3003 },
  { name: 'guest', port: 3004 },
  { name: 'notification', port: 3005 },
]

type Health = 'checking' | 'up' | 'down'

export function Home() {
  const { user } = useSession()
  const [health, setHealth] = useState<Record<string, Health>>(() => Object.fromEntries(SERVICES.map((s) => [s.name, 'checking'])))

  useEffect(() => {
    for (const s of SERVICES) {
      api(s.name, '/health')
        .then(() => setHealth((h) => ({ ...h, [s.name]: 'up' })))
        .catch(() => setHealth((h) => ({ ...h, [s.name]: 'down' })))
    }
  }, [])

  const up = Object.values(health).filter((h) => h === 'up').length

  return (
    <>
      <PageHeader index="00 / Overview" title="Plan. Book. Gather." />

      <div className="grid gap-6 md:grid-cols-3">
        <Panel title="Session" className="md:col-span-1">
          <p className="font-dot text-5xl font-extrabold uppercase">{user.role}</p>
          <p className="mt-3 break-all font-mono text-xs text-mute">{user.id}</p>
          <p className="mt-6 text-sm text-mute">Switch the role in the top bar to see the platform as a client, planner, vendor or admin.</p>
        </Panel>

        <Panel
          title="Services"
          meta={<span className="font-mono text-xs text-mute">{up}/{SERVICES.length} online</span>}
          className="md:col-span-2"
        >
          <ul className="divide-y divide-line">
            {SERVICES.map((s) => (
              <li key={s.name} className="flex items-center justify-between py-3">
                <span className="font-mono text-sm uppercase tracking-[0.14em]">{s.name}</span>
                <span className="flex items-center gap-6">
                  <span className="font-mono text-xs text-mute">:{s.port}</span>
                  <Status on={health[s.name] === 'down'}>{health[s.name] ?? '—'}</Status>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  )
}

import { createContext, useContext, useState, type ReactNode } from 'react'

export type Role = 'CLIENT' | 'PLANNER' | 'VENDOR' | 'ADMIN'
export interface User { id: string; role: Role; name: string }

// The services trust the x-user-id / x-user-role headers (no real login), so the UI lets you pick who you are.
export const DEMO_USERS: User[] = [
  { id: '00000000-0000-4000-8000-000000000001', role: 'CLIENT', name: 'Client' },
  { id: '00000000-0000-4000-8000-000000000002', role: 'PLANNER', name: 'Planner' },
  { id: '00000000-0000-4000-8000-000000000003', role: 'VENDOR', name: 'Vendor' },
  { id: '00000000-0000-4000-8000-000000000004', role: 'ADMIN', name: 'Admin' },
]

const STORAGE_KEY = 'eventlink.user'

export function currentUser(): User {
  const saved = localStorage.getItem(STORAGE_KEY)
  return DEMO_USERS.find((u) => u.id === saved) ?? DEMO_USERS[0]
}

const SessionContext = createContext<{ user: User; setUser: (u: User) => void } | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState(currentUser)
  const setUser = (u: User) => {
    localStorage.setItem(STORAGE_KEY, u.id)
    setUserState(u)
  }
  return <SessionContext.Provider value={{ user, setUser }}>{children}</SessionContext.Provider>
}

export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used inside SessionProvider')
  return ctx
}

import { useState } from 'react'

// Local YYYY-MM-DD (toISOString would shift the day in Sri Lanka's UTC+5:30).
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

/** Month grid. Days in `blocked` are red. Pass `onToggle` to make future days clickable. */
export function Calendar({ blocked, onToggle, busy }: { blocked: Set<string>; onToggle?: (date: string) => void; busy?: string | null }) {
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const today = ymd(new Date())
  const offset = (month.getDay() + 6) % 7 // Monday first
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="btn btn-ghost px-2" onClick={() => shift(-1)} aria-label="Previous month">←</button>
        <span className="font-mono text-xs uppercase tracking-[0.14em]">
          {month.toLocaleString('en-GB', { month: 'long', year: 'numeric' })}
        </span>
        <button type="button" className="btn btn-ghost px-2" onClick={() => shift(1)} aria-label="Next month">→</button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((d) => <span key={d} className="label pb-1 text-center">{d}</span>)}
        {Array.from({ length: offset }, (_, i) => <span key={`pad-${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const date = ymd(new Date(month.getFullYear(), month.getMonth(), i + 1))
          const isBlocked = blocked.has(date)
          const past = date < today
          return (
            <button
              key={date}
              type="button"
              disabled={!onToggle || past || busy === date}
              onClick={() => onToggle?.(date)}
              title={isBlocked ? `${date} — booked / blocked` : date}
              className={`aspect-square border font-mono text-xs transition-colors disabled:cursor-default ${
                isBlocked ? 'border-signal bg-signal text-surface' : 'border-line'
              } ${past ? 'opacity-30' : ''} ${date === today ? 'border-b-2 border-b-ink' : ''} ${
                onToggle && !past ? 'hover:border-ink' : ''
              } ${busy === date ? 'animate-pulse' : ''}`}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      <p className="mt-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-mute">
        <span className="size-2 bg-signal" /> Unavailable
        {onToggle && <span className="ml-auto">Click a day to toggle</span>}
      </p>
    </div>
  )
}

export const blockedDates = (availability: { date: string; status: string }[] = []) =>
  new Set(availability.filter((a) => a.status === 'BLOCKED').map((a) => a.date))

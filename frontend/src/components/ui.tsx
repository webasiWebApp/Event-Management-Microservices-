import type { ReactNode } from 'react'

export function PageHeader({ index, title, children }: { index: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
      <div>
        <p className="label">{index}</p>
        <h1 className="mt-2 font-dot text-4xl font-extrabold uppercase tracking-wider sm:text-5xl">{title}</h1>
      </div>
      {children}
    </header>
  )
}

export function Panel({ title, meta, children, className = '' }: { title?: string; meta?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel p-5 ${className}`}>
      {(title || meta) && (
        <div className="mb-4 flex items-center justify-between gap-4">
          {title && <h2 className="label text-ink">{title}</h2>}
          {meta}
        </div>
      )}
      {children}
    </section>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label mb-1.5 block">{label}</span>
      {children}
    </label>
  )
}

/** Status dot + text. `on` lights the dot red (a problem); otherwise it is black. */
export function Status({ on, children }: { on?: boolean; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em]">
      <span className={`size-2 ${on ? 'bg-signal' : 'bg-ink'}`} />
      {children}
    </span>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="border border-dashed border-line px-4 py-10 text-center font-mono text-xs uppercase tracking-[0.14em] text-mute">{children}</p>
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null
  return <p className="border-l-2 border-signal pl-3 font-mono text-xs text-signal">{error instanceof Error ? error.message : String(error)}</p>
}

/** Small square tag. `signal` makes it red for states that need attention. */
export function Tag({ signal, children }: { signal?: boolean; children: ReactNode }) {
  return (
    <span className={`inline-block border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] ${signal ? 'border-signal text-signal' : 'border-ink text-ink'}`}>
      {children}
    </span>
  )
}

export function Loading() {
  return <p className="label animate-pulse py-10 text-center">Loading…</p>
}

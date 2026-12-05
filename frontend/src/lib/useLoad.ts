import { useCallback, useEffect, useState } from 'react'

/** Runs `load` on mount and whenever `deps` change; `reload` runs it again after a write. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [loading, setLoading] = useState(true)

  // Callers pass the values `load` reads as `deps`, like useEffect.
  // eslint-disable-next-line react/use-memo, react-hooks/exhaustive-deps
  const run = useCallback(load, deps)

  const reload = useCallback(() => {
    setLoading(true)
    return run()
      .then((d) => { setData(d); setError(null) })
      .catch(setError)
      .finally(() => setLoading(false))
  }, [run])

  useEffect(() => {
    let live = true
    run()
      .then((d) => { if (live) { setData(d); setError(null) } })
      .catch((e) => { if (live) setError(e) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [run])

  return { data, error, loading, reload, setData }
}

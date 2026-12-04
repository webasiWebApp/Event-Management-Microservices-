import { Empty, PageHeader } from '../components/ui'

// Stand-in for pages that later phases build (see frontend/PLAN.csv). Replace the route element when done.
export function Placeholder({ phase, title }: { phase: string; title: string }) {
  return (
    <>
      <PageHeader index={`Phase ${phase}`} title={title} />
      <Empty>Not built yet — Phase {phase} in frontend/PLAN.csv</Empty>
    </>
  )
}

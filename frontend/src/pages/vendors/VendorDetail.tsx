import { Link, useParams } from 'react-router-dom'
import { blockedDates, Calendar } from '../../components/Calendar'
import { Empty, ErrorNote, Loading, PageHeader, Panel, Tag } from '../../components/ui'
import { api } from '../../lib/api'
import { useLoad } from '../../lib/useLoad'
import { isWebUrl, label, lkr, type Vendor } from '../../lib/vendors'

export function VendorDetail() {
  const { id } = useParams()
  const { data: v, error, loading } = useLoad(() => api<Vendor>('vendor', `/vendors/${id}`), [id])

  if (loading) return <Loading />
  if (!v) return <ErrorNote error={error} />

  return (
    <>
      <Link to="/vendors" className="label hover:text-ink">← All vendors</Link>
      <PageHeader index={`${label(v.category)} / ${v.district}`} title={v.businessName}>
        {v.status !== 'APPROVED' && <Tag signal>{label(v.status)}</Tag>}
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Packages" meta={<span className="font-mono text-xs text-mute">{v.packages.length}</span>}>
            {v.packages.length === 0 ? (
              <Empty>No packages yet</Empty>
            ) : (
              <ul className="divide-y divide-line">
                {[...v.packages].sort((a, b) => a.price - b.price).map((p) => (
                  <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{p.name}</h3>
                      <p className="mt-1 text-sm text-mute">{p.description}</p>
                    </div>
                    <span className="font-mono text-sm">{lkr(p.price)}</span>
                  </li>
                ))}
              </ul>
            )}
            {/* Phase 3: "Request booking" for CLIENT / PLANNER goes here. */}
          </Panel>

          {v.pastWorkExamples.length > 0 && (
            <Panel title="Past work">
              <ul className="space-y-2">
                {v.pastWorkExamples.map((url) => (
                  <li key={url} className="break-all font-mono text-sm">
                    {isWebUrl(url) ? (
                      <a href={url} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4 hover:decoration-signal">{url}</a>
                    ) : (
                      url
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <div className="space-y-6">
          <Panel title="Contact">
            {v.contactNumbers.length === 0 ? (
              <p className="text-sm text-mute">No numbers listed</p>
            ) : (
              <ul className="space-y-1 font-mono text-sm">
                {v.contactNumbers.map((n) => <li key={n}><a href={`tel:${n}`} className="hover:text-signal">{n}</a></li>)}
              </ul>
            )}
          </Panel>
          <Panel title="Availability">
            <Calendar blocked={blockedDates(v.availability)} />
          </Panel>
        </div>
      </div>
    </>
  )
}

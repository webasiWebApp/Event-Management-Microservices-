import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty, ErrorNote, Loading, PageHeader, Panel, Tag } from '../../components/ui'
import { api, send } from '../../lib/api'
import { useLoad } from '../../lib/useLoad'
import { isWebUrl, label, lkr, type Vendor, type VendorStatus } from '../../lib/vendors'

const TABS: VendorStatus[] = ['PENDING', 'INFO_REQUESTED', 'APPROVED', 'REJECTED']
type Action = 'APPROVE' | 'REJECT' | 'REQUEST_INFO'

export function AdminReview() {
  const [tab, setTab] = useState<VendorStatus>('PENDING')
  const { data: vendors, error, loading, reload } = useLoad(() => api<Vendor[]>('vendor', `/admin/vendors?status=${tab}`), [tab])

  return (
    <>
      <PageHeader index="01 / Admin" title="Review" />

      <div role="tablist" className="mb-8 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 font-mono text-xs uppercase tracking-[0.14em] ${
              tab === t ? 'border-signal text-ink' : 'border-transparent text-mute hover:text-ink'
            }`}
          >
            {label(t)}
          </button>
        ))}
      </div>

      <ErrorNote error={error} />
      {loading && !vendors ? (
        <Loading />
      ) : vendors?.length === 0 ? (
        <Empty>Nothing {label(tab).toLowerCase()}</Empty>
      ) : (
        <ul className="space-y-6">
          {vendors?.map((v) => <ReviewCard key={v.id} vendor={v} onDone={reload} />)}
        </ul>
      )}
    </>
  )
}

function ReviewCard({ vendor: v, onDone }: { vendor: Vendor; onDone: () => Promise<unknown> }) {
  const [note, setNote] = useState(v.reviewNote ?? '')
  const [busy, setBusy] = useState<Action | null>(null)
  const [error, setError] = useState<unknown>(null)

  const review = async (action: Action) => {
    // The service requires a note to reject or ask for more information.
    if (action !== 'APPROVE' && !note.trim()) return setError(new Error('Write a note for the vendor first'))
    setBusy(action)
    setError(null)
    try {
      await api('vendor', `/admin/vendors/${v.id}/review`, send('PATCH', { action, note: note.trim() || undefined }))
      await onDone()
    } catch (e) {
      setError(e)
    } finally {
      setBusy(null)
    }
  }

  return (
    <li>
      <Panel
        title={`${label(v.category)} / ${v.district}`}
        meta={<Tag signal={v.status !== 'APPROVED'}>{label(v.status)}</Tag>}
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="text-xl font-semibold">
              <Link to={`/vendors/${v.id}`} className="hover:text-signal">{v.businessName}</Link>
            </h2>
            <dl className="mt-4 space-y-2 font-mono text-xs">
              <div className="flex gap-3"><dt className="w-20 text-mute">Contact</dt><dd>{v.contactNumbers.join(', ') || '—'}</dd></div>
              <div className="flex gap-3"><dt className="w-20 text-mute">Owner</dt><dd className="break-all">{v.ownerUserId}</dd></div>
              <div className="flex gap-3">
                <dt className="w-20 shrink-0 text-mute">Past work</dt>
                <dd className="min-w-0 space-y-1">
                  {v.pastWorkExamples.length === 0 && '—'}
                  {v.pastWorkExamples.map((url) => (
                    <p key={url} className="break-all">
                      {isWebUrl(url) ? <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-signal">{url}</a> : url}
                    </p>
                  ))}
                </dd>
              </div>
            </dl>
            <p className="label mt-6 mb-2">Packages ({v.packages.length})</p>
            <ul className="space-y-1 text-sm">
              {v.packages.length === 0 && <li className="text-mute">None yet</li>}
              {v.packages.map((p) => (
                <li key={p.id} className="flex justify-between gap-4"><span>{p.name}</span><span className="font-mono text-xs">{lkr(p.price)}</span></li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <label className="block">
              <span className="label mb-1.5 block">Note to vendor (required to reject or ask for info)</span>
              <textarea className="field min-h-24" value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <ErrorNote error={error} />
            <div className="mt-auto flex flex-wrap gap-2">
              {v.status !== 'APPROVED' && (
                <button className="btn btn-signal" disabled={!!busy} onClick={() => review('APPROVE')}>{busy === 'APPROVE' ? '…' : 'Approve'}</button>
              )}
              {v.status !== 'INFO_REQUESTED' && (
                <button className="btn" disabled={!!busy} onClick={() => review('REQUEST_INFO')}>{busy === 'REQUEST_INFO' ? '…' : 'Ask for info'}</button>
              )}
              {v.status !== 'REJECTED' && (
                <button className="btn" disabled={!!busy} onClick={() => review('REJECT')}>{busy === 'REJECT' ? '…' : 'Reject'}</button>
              )}
            </div>
          </div>
        </div>
      </Panel>
    </li>
  )
}

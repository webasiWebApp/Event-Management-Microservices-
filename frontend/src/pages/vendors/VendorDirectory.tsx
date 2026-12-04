import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty, ErrorNote, Field, Loading, PageHeader } from '../../components/ui'
import { api } from '../../lib/api'
import { useLoad } from '../../lib/useLoad'
import { CATEGORIES, DISTRICTS, fromPrice, label, lkr, type Vendor } from '../../lib/vendors'

export function VendorDirectory() {
  const [category, setCategory] = useState('')
  const [district, setDistrict] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  const query = new URLSearchParams(Object.entries({ category, district, maxPrice }).filter(([, v]) => v !== '')).toString()
  const { data: vendors, error, loading } = useLoad(() => api<Vendor[]>('vendor', `/vendors${query ? `?${query}` : ''}`), [query])

  return (
    <>
      <PageHeader index="01 / Directory" title="Vendors">
        <p className="font-mono text-xs text-mute">{vendors ? `${vendors.length} approved` : ''}</p>
      </PageHeader>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Field label="Category">
          <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
          </select>
        </Field>
        <Field label="District">
          <select className="field" value={district} onChange={(e) => setDistrict(e.target.value)}>
            <option value="">All</option>
            {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Max price (LKR)">
          <input className="field" type="number" min={0} placeholder="Any" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
        </Field>
      </div>

      <ErrorNote error={error} />
      {loading && !vendors ? (
        <Loading />
      ) : vendors?.length === 0 ? (
        <Empty>No vendors match</Empty>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {vendors?.map((v, i) => {
            const from = fromPrice(v)
            return (
              <li key={v.id}>
                <Link to={`/vendors/${v.id}`} className="panel group flex h-full flex-col p-5 transition-colors hover:border-b-signal">
                  <div className="flex items-start justify-between gap-4">
                    <span className="label">{String(i + 1).padStart(2, '0')} / {label(v.category)}</span>
                    <span className="size-2 bg-ink transition-colors group-hover:bg-signal" />
                  </div>
                  <h2 className="mt-4 text-xl font-semibold">{v.businessName}</h2>
                  <p className="mt-1 text-sm text-mute">{v.district}</p>
                  <div className="mt-auto flex items-end justify-between pt-6">
                    <span className="font-mono text-xs text-mute">{v.packages.length} package{v.packages.length === 1 ? '' : 's'}</span>
                    <span className="font-mono text-sm">{from === null ? '—' : `from ${lkr(from)}`}</span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

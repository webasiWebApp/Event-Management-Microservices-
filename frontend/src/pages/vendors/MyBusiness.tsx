import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { blockedDates, Calendar } from '../../components/Calendar'
import { Empty, ErrorNote, Field, Loading, PageHeader, Panel, Tag } from '../../components/ui'
import { api, send } from '../../lib/api'
import { useLoad } from '../../lib/useLoad'
import { CATEGORIES, DISTRICTS, label, lkr, type Availability, type Package, type Vendor } from '../../lib/vendors'

type ProfileInput = Pick<Vendor, 'businessName' | 'category' | 'district' | 'contactNumbers' | 'pastWorkExamples'>

/** Runs an async action, tracking busy state and the last error for a form. */
function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
      return true
    } catch (e) {
      setError(e)
      return false
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}

const STATUS_COPY: Record<Vendor['status'], string> = {
  PENDING: 'Waiting for admin review. Add your packages now; clients see you once you are approved.',
  APPROVED: 'Live in the directory. Clients can find and book you.',
  REJECTED: 'Your profile was rejected. See the note below.',
  INFO_REQUESTED: 'The admin needs more information. Update your profile, see the note below.',
}

export function MyBusiness() {
  const { data, error, loading, reload } = useLoad(() => api<Vendor[]>('vendor', '/vendors/mine'))
  const vendor = data?.[0]

  if (loading && !data) return <Loading />
  if (error && !data) return <ErrorNote error={error} />

  if (!vendor) {
    return (
      <>
        <PageHeader index="01 / Onboarding" title="Your business" />
        <Panel title="Create your vendor profile" className="max-w-2xl">
          <p className="mb-6 text-sm text-mute">An admin reviews every new profile before it appears in the directory.</p>
          <ProfileForm submitLabel="Submit for review" onSubmit={(input) => api('vendor', '/vendors', send('POST', input)).then(reload)} />
        </Panel>
      </>
    )
  }

  return (
    <>
      <PageHeader index={`${label(vendor.category)} / ${vendor.district}`} title={vendor.businessName}>
        {vendor.status === 'APPROVED' && <Link to={`/vendors/${vendor.id}`} className="btn">View public page</Link>}
      </PageHeader>

      <section className={`panel mb-6 flex flex-wrap items-start gap-4 p-5 ${vendor.status === 'APPROVED' ? '' : 'border-b-signal'}`}>
        <Tag signal={vendor.status !== 'APPROVED'}>{label(vendor.status)}</Tag>
        <div className="min-w-0 flex-1">
          <p className="text-sm">{STATUS_COPY[vendor.status]}</p>
          {vendor.reviewNote && <p className="mt-2 border-l-2 border-signal pl-3 font-mono text-xs">Admin note: {vendor.reviewNote}</p>}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Packages vendor={vendor} onChange={reload} />
          <Panel title="Profile">
            <ProfileForm
              initial={vendor}
              submitLabel="Save profile"
              onSubmit={(input) => api('vendor', `/vendors/${vendor.id}`, send('PATCH', input)).then(reload)}
            />
          </Panel>
        </div>
        <div className="lg:col-span-2">
          <AvailabilityEditor vendor={vendor} />
        </div>
      </div>
    </>
  )
}

function ProfileForm({ initial, submitLabel, onSubmit }: { initial?: ProfileInput; submitLabel: string; onSubmit: (input: ProfileInput) => Promise<unknown> }) {
  const [businessName, setBusinessName] = useState(initial?.businessName ?? '')
  const [category, setCategory] = useState(initial?.category ?? CATEGORIES[0])
  const [district, setDistrict] = useState(initial?.district ?? 'Colombo')
  const [contacts, setContacts] = useState(initial?.contactNumbers.join(', ') ?? '')
  const [pastWork, setPastWork] = useState(initial?.pastWorkExamples.join('\n') ?? '')
  const { busy, error, run } = useAction()
  const [saved, setSaved] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaved(false)
    const ok = await run(() =>
      onSubmit({
        businessName: businessName.trim(),
        category,
        district,
        contactNumbers: contacts.split(',').map((c) => c.trim()).filter(Boolean),
        pastWorkExamples: pastWork.split('\n').map((u) => u.trim()).filter(Boolean),
      }),
    )
    setSaved(ok)
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Business name">
        <input className="field" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category">
          <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            {/* Keep an older free-text category selectable. */}
            {[...new Set([category, ...CATEGORIES])].map((c) => <option key={c} value={c}>{label(c)}</option>)}
          </select>
        </Field>
        <Field label="District">
          <select className="field" value={district} onChange={(e) => setDistrict(e.target.value)}>
            {[...new Set([district, ...DISTRICTS])].map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Contact numbers (comma separated)">
        <input className="field" required placeholder="0771234567, 0112345678" value={contacts} onChange={(e) => setContacts(e.target.value)} />
      </Field>
      <Field label="Past work links (one per line)">
        <textarea className="field min-h-24" placeholder="https://…" value={pastWork} onChange={(e) => setPastWork(e.target.value)} />
      </Field>
      <ErrorNote error={error} />
      <div className="flex items-center gap-4">
        <button className="btn btn-signal" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
        {saved && initial && <span className="label">Saved</span>}
      </div>
    </form>
  )
}

function Packages({ vendor, onChange }: { vendor: Vendor; onChange: () => Promise<unknown> }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const remove = useAction()
  const base = `/vendors/${vendor.id}/packages`

  return (
    <Panel
      title="Packages"
      meta={!adding && <button className="btn" onClick={() => setAdding(true)}>+ Add</button>}
    >
      {adding && (
        <div className="mb-4 border border-dashed border-line p-4">
          <PackageForm
            submitLabel="Add package"
            onCancel={() => setAdding(false)}
            onSubmit={(input) => api('vendor', base, send('POST', input)).then(onChange).then(() => setAdding(false))}
          />
        </div>
      )}
      <ErrorNote error={remove.error} />
      {vendor.packages.length === 0 && !adding ? (
        <Empty>No packages yet — clients book packages</Empty>
      ) : (
        <ul className="divide-y divide-line">
          {[...vendor.packages].sort((a, b) => a.price - b.price).map((p) =>
            editing === p.id ? (
              <li key={p.id} className="py-4">
                <PackageForm
                  initial={p}
                  submitLabel="Save"
                  onCancel={() => setEditing(null)}
                  onSubmit={(input) => api('vendor', `${base}/${p.id}`, send('PATCH', input)).then(onChange).then(() => setEditing(null))}
                />
              </li>
            ) : (
              <li key={p.id} className="flex flex-wrap items-baseline gap-x-6 gap-y-2 py-4">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{p.name}</h3>
                  <p className="mt-1 text-sm text-mute">{p.description}</p>
                </div>
                <span className="font-mono text-sm">{lkr(p.price)}</span>
                <span className="flex gap-1">
                  <button className="btn btn-ghost px-2" onClick={() => setEditing(p.id)}>Edit</button>
                  <button
                    className="btn btn-ghost px-2"
                    disabled={remove.busy}
                    onClick={() => confirm(`Delete "${p.name}"?`) && remove.run(() => api('vendor', `${base}/${p.id}`, send('DELETE')).then(onChange))}
                  >
                    Delete
                  </button>
                </span>
              </li>
            ),
          )}
        </ul>
      )}
    </Panel>
  )
}

function PackageForm({ initial, submitLabel, onSubmit, onCancel }: {
  initial?: Package
  submitLabel: string
  onSubmit: (input: Pick<Package, 'name' | 'description' | 'price'>) => Promise<unknown>
  onCancel: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [price, setPrice] = useState(initial ? String(initial.price) : '')
  const { busy, error, run } = useAction()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(() => onSubmit({ name: name.trim(), description: description.trim(), price: Number(price) }))
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Name">
          <input className="field" required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Price (LKR)">
          <input className="field" required type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
      </div>
      <Field label="Description">
        <textarea className="field min-h-20" required value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <ErrorNote error={error} />
      <div className="flex gap-2">
        <button className="btn btn-signal" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

function AvailabilityEditor({ vendor }: { vendor: Vendor }) {
  const [availability, setAvailability] = useState<Availability[]>(vendor.availability ?? [])
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)
  const blocked = blockedDates(availability)

  const toggle = async (date: string) => {
    setBusy(date)
    setError(null)
    try {
      const status = blocked.has(date) ? 'AVAILABLE' : 'BLOCKED'
      const [saved] = await api<Availability[]>('vendor', `/vendors/${vendor.id}/availability`, send('POST', { item: { date, status } }))
      setAvailability((list) => [...list.filter((a) => a.date !== date), saved])
    } catch (e) {
      setError(e)
    } finally {
      setBusy(null)
    }
  }

  return (
    <Panel title="Availability">
      <p className="mb-4 text-sm text-mute">Block days you cannot take work. Accepted bookings block their day automatically.</p>
      <Calendar blocked={blocked} onToggle={toggle} busy={busy} />
      <div className="mt-3"><ErrorNote error={error} /></div>
    </Panel>
  )
}

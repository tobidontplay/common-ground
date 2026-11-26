import { useEffect, useState, type FormEvent } from 'react'
import { useAuthProfileReady, useQuery } from 'deepspace'
import { Link, useSearchParams } from 'react-router-dom'
import { Layers3 } from 'lucide-react'
import { Eyebrow, EmptyState, Notice, StatusPill, Button } from '../../../components/common-ground'
import { invokeAction } from '../../../lib/action-client'

interface Option { readonly kind: 'accommodation' | 'transport' | 'activity'; readonly title: string; readonly description: string; readonly groupCostCents: number; readonly inclusivePriceDescription: string; readonly comfort: number; readonly convenience: number; readonly experience: number; readonly status: string }
interface Overview { readonly members: readonly { userId: string; role: 'organizer' | 'member' }[] }
interface EditForm { title: string; description: string; groupCost: string; priceNote: string; comfort: string; convenience: string; experience: string }
const toForm = (option: Option): EditForm => ({ title: option.title, description: option.description, groupCost: (option.groupCostCents / 100).toFixed(2), priceNote: option.inclusivePriceDescription, comfort: String(option.comfort), convenience: String(option.convenience), experience: String(option.experience) })

export default function TripOptionsPage() {
  const { user } = useAuthProfileReady({ requireUser: true })
  const [params] = useSearchParams()
  const tripId = params.get('tripId') ?? ''
  const query = useQuery<Option>('trip_options', { where: tripId ? { tripId, status: 'active' } : { tripId: '__missing__' }, limit: 50 })
  const [overview, setOverview] = useState<Overview | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<EditForm | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const isOrganizer = !!user?.id && !!overview?.members.some((member) => member.userId === user.id && member.role === 'organizer')

  useEffect(() => { if (tripId) void invokeAction<Overview>('getTripOverview', { tripId }).then(setOverview).catch(() => setOverview(null)) }, [tripId])

  async function archive(optionId: string) {
    setMessage(null)
    try { await invokeAction('archiveOption', { tripId, optionId }); setMessage('Option archived from the active shortlist.') }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Option could not be archived') }
  }

  async function update(event: FormEvent<HTMLFormElement>, optionId: string) {
    event.preventDefault()
    if (!form) return
    setSaving(true); setMessage(null)
    try { await invokeAction('updateOption', { tripId, optionId, title: form.title, description: form.description, groupCostCents: Math.round(Number(form.groupCost) * 100), inclusivePriceDescription: form.priceNote, comfort: Number(form.comfort), convenience: Number(form.convenience), experience: Number(form.experience) }); setEditingId(null); setForm(null); setMessage('Option updated for the group room.') }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Option could not be updated') }
    finally { setSaving(false) }
  }

  return <div className="cg-app-page"><div className="mx-auto max-w-4xl px-5 py-10 sm:px-8 lg:py-14"><Link to="/home" className="cg-button cg-button-ghost cg-button-sm">Back to My trips</Link><div className="mt-10"><Eyebrow icon={<Layers3 className="h-3.5 w-3.5" aria-hidden="true" />} tone="indigo">Finite shortlist</Eyebrow><h1 className="mt-4 text-4xl font-semibold tracking-[-0.06em]">Trip options.</h1><p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">Organizer-curated possibilities, not live prices or booking inventory.</p></div>{message && <div className="mt-6"><Notice title="Shortlist update" tone={message.includes('could not') ? 'muted' : 'success'}>{message}</Notice></div>}{query.status === 'error' ? <div className="mt-8"><Notice title="Options could not load" tone="muted">Refresh the page and try again.</Notice></div> : query.records.length === 0 ? <div className="mt-8"><EmptyState title="No options yet">An organizer can add accommodation, transport, and activity options from My trips.</EmptyState></div> : <div className="mt-8 grid gap-4 sm:grid-cols-2">{query.records.map((record) => { const option = record.data; const editing = editingId === record.recordId; return <article key={record.recordId} className="cg-card-surface"><div className="flex items-start justify-between gap-3"><StatusPill tone="indigo">{option.kind}</StatusPill><StatusPill tone="muted">{option.status}</StatusPill></div>{editing && form ? <form className="mt-5 grid gap-4" onSubmit={(event) => update(event, record.recordId)}><label className="grid gap-2 text-sm font-medium">Title<input required maxLength={160} className="cg-field" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label><label className="grid gap-2 text-sm font-medium">Description<textarea required maxLength={1000} className="cg-field min-h-24" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label><label className="grid gap-2 text-sm font-medium">Group cost in dollars<input required min="0" step="0.01" type="number" className="cg-field" value={form.groupCost} onChange={(event) => setForm({ ...form, groupCost: event.target.value })} /></label><label className="grid gap-2 text-sm font-medium">Price note<input required maxLength={500} className="cg-field" value={form.priceNote} onChange={(event) => setForm({ ...form, priceNote: event.target.value })} /></label><div className="grid gap-3 sm:grid-cols-3"><label className="grid gap-2 text-sm text-muted-foreground">Comfort<input required min="1" max="10" type="number" className="cg-field" value={form.comfort} onChange={(event) => setForm({ ...form, comfort: event.target.value })} /></label><label className="grid gap-2 text-sm text-muted-foreground">Convenience<input required min="1" max="10" type="number" className="cg-field" value={form.convenience} onChange={(event) => setForm({ ...form, convenience: event.target.value })} /></label><label className="grid gap-2 text-sm text-muted-foreground">Experience<input required min="1" max="10" type="number" className="cg-field" value={form.experience} onChange={(event) => setForm({ ...form, experience: event.target.value })} /></label></div><div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => { setEditingId(null); setForm(null) }}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</Button></div></form> : <><h2 className="mt-5 text-xl font-semibold">{option.title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{option.description}</p><p className="cg-mono mt-5 text-lg text-primary">${(option.groupCostCents / 100).toFixed(2)}</p><p className="mt-1 text-xs text-muted-foreground">{option.inclusivePriceDescription}</p>{isOrganizer && <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border pt-4"><Button variant="ghost" size="sm" onClick={() => { setEditingId(record.recordId); setForm(toForm(option)) }}>Edit</Button><Button variant="secondary" size="sm" onClick={() => void archive(record.recordId)}>Archive</Button></div>}</>}</article> })}</div>}</div></div>
}

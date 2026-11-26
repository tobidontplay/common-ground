import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from 'deepspace'
import { Button, Eyebrow, EmptyState, Notice } from '../../../components/common-ground'
import { invokeAction } from '../../../lib/action-client'

interface TripRecord { readonly name: string; readonly destination: string }
interface TripForm { budget: string; comfort: string; convenience: string; experience: string }

export default function PreferencesPage() {
  const [params] = useSearchParams()
  const trips = useQuery<TripRecord>('trips', { limit: 20, orderBy: 'createdAt', orderDir: 'desc' }).records
  const tripId = params.get('tripId') ?? trips[0]?.recordId
  const selected = trips.find((trip) => trip.recordId === tripId)
  const [form, setForm] = useState<TripForm>({ budget: '', comfort: '34', convenience: '33', experience: '33' })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const total = Number(form.comfort) + Number(form.convenience) + Number(form.experience)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage(null)
    if (!tripId) return
    if (!Number.isFinite(Number(form.budget)) || Number(form.budget) < 0) { setMessage('Enter a non-negative budget.'); return }
    if (total !== 100) { setMessage('Your three weights must total 100%.'); return }
    setSaving(true)
    try {
      await invokeAction('savePrivateConstraints', { tripId, maxBudgetCents: Math.round(Number(form.budget) * 100), weights: { comfort: Number(form.comfort), convenience: Number(form.convenience), experience: Number(form.experience) } })
      setMessage('Saved privately for this trip.')
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Preferences could not be saved')
    } finally { setSaving(false) }
  }

  return <div className="cg-app-page"><div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 lg:py-14"><Link to="/home" className="cg-button cg-button-ghost cg-button-sm">Back to My trips</Link><div className="mt-10"><Eyebrow tone="success">Private vault</Eyebrow><h1 className="mt-4 text-4xl font-semibold tracking-[-0.06em]">Your constraints stay yours.</h1><p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">Only a safe readiness signal and aggregate recommendation can leave this form.</p></div>{!tripId ? <div className="mt-8"><EmptyState title="Create a trip first">Private preferences belong to a real trip room.</EmptyState></div> : <form className="cg-card-surface mt-8 grid gap-5" onSubmit={submit}><div><p className="cg-label">Selected room</p><h2 className="mt-2 text-xl font-semibold">{selected?.data.name ?? 'Trip room'}</h2><p className="mt-1 text-sm text-muted-foreground">{selected?.data.destination ?? 'Authorized trip record'}</p></div><label className="grid gap-2 text-sm font-medium">Maximum budget per person in dollars<input required type="number" min="0" step="0.01" inputMode="decimal" className="cg-field" value={form.budget} onChange={(event) => setForm({ ...form, budget: event.target.value })} /></label><fieldset className="grid gap-3"><legend className="text-sm font-medium">What matters most to you?</legend><div className="grid gap-4 sm:grid-cols-3"><label className="grid gap-2 text-sm text-muted-foreground">Comfort<input type="number" min="0" max="100" className="cg-field" value={form.comfort} onChange={(event) => setForm({ ...form, comfort: event.target.value })} /></label><label className="grid gap-2 text-sm text-muted-foreground">Convenience<input type="number" min="0" max="100" className="cg-field" value={form.convenience} onChange={(event) => setForm({ ...form, convenience: event.target.value })} /></label><label className="grid gap-2 text-sm text-muted-foreground">Experience<input type="number" min="0" max="100" className="cg-field" value={form.experience} onChange={(event) => setForm({ ...form, experience: event.target.value })} /></label></div></fieldset><p className={total === 100 ? 'text-sm text-success' : 'text-sm text-muted-foreground'} aria-live="polite">Total: {Number.isFinite(total) ? total : 0}%</p>{message && <Notice title={message.startsWith('Saved') ? 'Saved' : 'Check your preferences'} tone={message.startsWith('Saved') ? 'success' : 'muted'}>{message}</Notice>}<div className="flex justify-end"><Button type="submit" disabled={saving}>{saving ? 'Saving privately...' : 'Save preferences'}</Button></div></form>}</div></div>
}

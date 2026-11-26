import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Eyebrow, Notice } from '../../../components/common-ground'
import { invokeAction } from '../../../lib/action-client'

export default function CreateTripPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [destination, setDestination] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await invokeAction<{ tripId: string }>('createTrip', { name, destination, startDate: startDate || undefined, endDate: endDate || undefined })
      navigate('/home')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Trip could not be created')
    } finally {
      setSaving(false)
    }
  }

  return <div className="cg-app-page"><div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 lg:py-14"><Link to="/home" className="cg-button cg-button-ghost cg-button-sm">Back to My trips</Link><div className="mt-10"><Eyebrow>Organizer setup</Eyebrow><h1 className="mt-4 text-4xl font-semibold tracking-[-0.06em]">Start a real trip room.</h1><p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">Create the shared shell first. Dates are optional, and member budgets stay private.</p></div><form className="cg-card-surface mt-8 grid gap-5" onSubmit={submit}><div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-2 text-sm font-medium">Trip name<input required maxLength={160} className="cg-field" value={name} onChange={(event) => setName(event.target.value)} /></label><label className="grid gap-2 text-sm font-medium">Destination<input required maxLength={160} className="cg-field" value={destination} onChange={(event) => setDestination(event.target.value)} /></label><label className="grid gap-2 text-sm font-medium">Start date<input type="date" className="cg-field" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label className="grid gap-2 text-sm font-medium">End date<input type="date" className="cg-field" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label></div>{error && <Notice title="Trip could not be created" tone="muted">{error}</Notice>}<div className="flex justify-end"><Button type="submit" disabled={saving}>{saving ? 'Creating trip...' : 'Create trip'}</Button></div></form></div></div>
}

import { useState, type FormEvent } from 'react'
import { getAuthToken, useAuthProfileReady, useQuery } from 'deepspace'
import { ArrowUpRight, CalendarDays, Check, CirclePlus, Layers3, LockKeyhole, MapPin, Sparkles, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ActionHint, AvatarStack, Button, DetailLine, Eyebrow, EmptyState, Metric, Notice, ReadinessRow, StatusMeta, StatusPill } from '../../components/common-ground'

const members = [
  { name: 'Maya', initials: 'M', tone: 'bg-primary text-primary-foreground' },
  { name: 'Andre', initials: 'A', tone: 'bg-info text-info-foreground' },
  { name: 'Priya', initials: 'P', tone: 'bg-success text-success-foreground' },
  { name: 'Jonah', initials: 'J', tone: 'bg-[#d9b8a9] text-[#241711]' },
] as const

interface TripRecord {
  readonly name: string
  readonly destination: string
  readonly startDate?: string
  readonly endDate?: string
  readonly status: string
}

interface CreateTripForm {
  name: string
  destination: string
  startDate: string
  endDate: string
}

interface CreateOptionForm {
  kind: 'accommodation' | 'transport' | 'activity'
  title: string
  description: string
  groupCost: string
  inclusivePriceDescription: string
  comfort: string
  convenience: string
  experience: string
}

const emptyForm: CreateTripForm = { name: '', destination: '', startDate: '', endDate: '' }
const emptyOptionForm: CreateOptionForm = { kind: 'accommodation', title: '', description: '', groupCost: '', inclusivePriceDescription: 'Estimated group price, not a live quote', comfort: '7', convenience: '7', experience: '7' }

async function createTrip(input: CreateTripForm): Promise<{ tripId: string }> {
  const token = await getAuthToken()
  if (!token) throw new Error('Sign in is required to create a trip')
  const response = await fetch('/api/actions/createTrip', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...input, startDate: input.startDate || undefined, endDate: input.endDate || undefined }),
  })
  const payload = await response.json() as { success?: boolean; data?: { tripId?: string }; error?: string }
  if (!response.ok || !payload.success || !payload.data?.tripId) throw new Error(payload.error ?? 'Trip could not be created')
  return { tripId: payload.data.tripId }
}

async function createOption(tripId: string, input: CreateOptionForm): Promise<void> {
  const token = await getAuthToken()
  if (!token) throw new Error('Sign in is required to add an option')
  const optionKey = `${input.kind}-${input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now()}`
  const response = await fetch('/api/actions/createOption', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tripId,
      optionKey,
      kind: input.kind,
      title: input.title,
      description: input.description,
      groupCostCents: Math.round(Number(input.groupCost) * 100),
      inclusivePriceDescription: input.inclusivePriceDescription,
      comfort: Number(input.comfort),
      convenience: Number(input.convenience),
      experience: Number(input.experience),
    }),
  })
  const payload = await response.json() as { success?: boolean; error?: string }
  if (!response.ok || !payload.success) throw new Error(payload.error ?? 'Trip option could not be saved')
}

async function createInvite(tripId: string, email: string): Promise<{ token: string; expiresAt: string }> {
  const token = await getAuthToken()
  if (!token) throw new Error('Sign in is required to invite a member')
  const response = await fetch('/api/actions/createInvite', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ tripId, email }),
  })
  const payload = await response.json() as { success?: boolean; data?: { inviteToken?: string; expiresAt?: string }; error?: string }
  if (!response.ok || !payload.success || !payload.data?.inviteToken || !payload.data.expiresAt) throw new Error(payload.error ?? 'Invite could not be created')
  return { token: payload.data.inviteToken, expiresAt: payload.data.expiresAt }
}

async function redeemInvite(tokenValue: string): Promise<void> {
  const token = await getAuthToken()
  if (!token) throw new Error('Sign in is required to redeem an invite')
  const response = await fetch('/api/actions/redeemInvite', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: tokenValue }),
  })
  const payload = await response.json() as { success?: boolean; error?: string }
  if (!response.ok || !payload.success) throw new Error(payload.error ?? 'Invite could not be redeemed')
}

export default function HomePage() {
  const { isSignedIn, user } = useAuthProfileReady({ requireUser: true })
  const [form, setForm] = useState<CreateTripForm>(emptyForm)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [optionTripId, setOptionTripId] = useState<string | null>(null)
  const [optionForm, setOptionForm] = useState<CreateOptionForm>(emptyOptionForm)
  const [optionSaving, setOptionSaving] = useState(false)
  const [optionMessage, setOptionMessage] = useState<string | null>(null)
  const [inviteTripId, setInviteTripId] = useState<string | null>(null)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteSaving, setInviteSaving] = useState(false)
  const [inviteMessage, setInviteMessage] = useState<string | null>(null)
  const [inviteLink, setInviteLink] = useState<string | null>(null)
  const [inviteToken, setInviteToken] = useState(() => typeof window === 'undefined' ? '' : new URLSearchParams(window.location.hash.slice(1)).get('invite') ?? '')
  const [redeemSaving, setRedeemSaving] = useState(false)
  const greeting = user?.name?.split(' ')[0] ?? 'there'
  const tripQuery = useQuery<TripRecord>('trips', {
    where: user?.id ? { collaborators: user.id } : { collaborators: '__not_signed_in__' },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 20,
  })
  const trips = tripQuery.records

  async function handleCreateTrip(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setFormError(null)
    try {
      await createTrip(form)
      setForm(emptyForm)
      setShowCreateForm(false)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Trip could not be created')
    } finally {
      setSaving(false)
    }
  }

  async function handleCreateOption(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!optionTripId) return
    setOptionSaving(true)
    setOptionMessage(null)
    try {
      await createOption(optionTripId, optionForm)
      setOptionForm(emptyOptionForm)
      setOptionMessage('Option saved for the group room.')
    } catch (error) {
      setOptionMessage(error instanceof Error ? error.message : 'Trip option could not be saved')
    } finally {
      setOptionSaving(false)
    }
  }

  async function handleCreateInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const targetTripId = inviteTripId ?? trips[0]?.recordId
    if (!targetTripId) return
    setInviteSaving(true)
    setInviteMessage(null)
    setInviteLink(null)
    try {
      const invite = await createInvite(targetTripId, inviteEmail)
      setInviteEmail('')
      setInviteLink(`${window.location.origin}/home#invite=${encodeURIComponent(invite.token)}`)
      setInviteMessage(`Invite ready until ${new Date(invite.expiresAt).toLocaleDateString()}. Copy it before closing this panel.`)
    } catch (error) {
      setInviteMessage(error instanceof Error ? error.message : 'Invite could not be created')
    } finally {
      setInviteSaving(false)
    }
  }

  async function handleRedeemInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setRedeemSaving(true)
    setInviteMessage(null)
    try {
      await redeemInvite(inviteToken)
      setInviteMessage('You joined the trip. Refreshing the room list.')
      window.history.replaceState({}, '', '/home')
      window.location.reload()
    } catch (error) {
      setInviteMessage(error instanceof Error ? error.message : 'Invite could not be redeemed')
    } finally {
      setRedeemSaving(false)
    }
  }

  return <div className="cg-app-page"><div className="mx-auto max-w-[90rem] px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
    <div className="flex flex-col gap-6 border-b border-border pb-8 lg:flex-row lg:items-end lg:justify-between"><div><Eyebrow icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}>{isSignedIn ? `Welcome back, ${greeting}` : 'Preview workspace'}</Eyebrow><h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-[-0.06em] sm:text-5xl">Trips worth finding common ground for.</h1><p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">A calm place to shape a finite shortlist, protect private constraints, and make a decision your group can stand behind.</p></div><Button variant="secondary" size="lg" onClick={() => setShowCreateForm((open) => !open)} disabled={!isSignedIn}><CirclePlus className="h-4 w-4" aria-hidden="true" /> Create trip</Button></div>
    {!isSignedIn && <Notice title="Sign in to create a real trip" tone="indigo" icon={<LockKeyhole className="h-4 w-4" aria-hidden="true" />}>The public Miami sandbox remains fictional. Real trips are saved to DeepSpace and are scoped to their members.</Notice>}
    {inviteToken && isSignedIn && <form className="cg-card-surface mt-6 grid gap-4" onSubmit={handleRedeemInvite} aria-labelledby="redeem-invite-heading"><div><p className="cg-label">Trip invitation</p><h2 id="redeem-invite-heading" className="mt-2 text-xl font-semibold tracking-[-0.04em]">Join a Common Ground room</h2><p className="mt-2 text-sm text-muted-foreground">The invite is checked against your signed-in email and expires after seven days.</p></div><label className="grid gap-2 text-sm font-medium">Invite token<input required minLength={32} className="cg-field font-mono text-xs" value={inviteToken} onChange={(event) => setInviteToken(event.target.value)} /></label><div className="flex justify-end"><Button type="submit" disabled={redeemSaving}>{redeemSaving ? 'Joining...' : 'Join trip'}</Button></div></form>}
    {isSignedIn && trips.length > 0 && <form className="cg-card-surface mt-6 grid gap-4" onSubmit={handleCreateInvite} aria-labelledby="create-invite-heading"><div><p className="cg-label">Organizer tools</p><h2 id="create-invite-heading" className="mt-2 text-xl font-semibold tracking-[-0.04em]">Invite someone into a room</h2><p className="mt-2 text-sm text-muted-foreground">Invites expire after seven days and can only be redeemed by the matching signed-in email.</p></div><div className="grid gap-4 md:grid-cols-2"><label className="grid gap-2 text-sm font-medium">Room<select className="cg-field" value={inviteTripId ?? trips[0]?.recordId ?? ''} onChange={(event) => setInviteTripId(event.target.value)}>{trips.map((trip) => <option key={trip.recordId} value={trip.recordId}>{trip.data.name}</option>)}</select></label><label className="grid gap-2 text-sm font-medium">Member email<input required type="email" className="cg-field" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="friend@example.com" /></label></div>{inviteMessage && <p className="text-sm text-muted-foreground" role="status">{inviteMessage}</p>}{inviteLink && <label className="grid gap-2 text-sm font-medium" htmlFor="invite-link">Copyable invite link<input id="invite-link" readOnly className="cg-field font-mono text-xs" value={inviteLink} onFocus={(event) => event.currentTarget.select()} /></label>}<div className="flex justify-end"><Button type="submit" disabled={inviteSaving}>{inviteSaving ? 'Creating invite...' : 'Create invite'}</Button></div></form>}
    {showCreateForm && <form className="cg-card-surface mt-6 grid gap-4" onSubmit={handleCreateTrip} aria-labelledby="create-trip-heading"><div><p className="cg-label">New room</p><h2 id="create-trip-heading" className="mt-2 text-xl font-semibold tracking-[-0.04em]">Start with the shared details</h2><p className="mt-2 text-sm text-muted-foreground">Dates are optional. Invite members and add options after the room exists.</p></div><div className="grid gap-4 md:grid-cols-2"><label className="grid gap-2 text-sm font-medium">Trip name<input required maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="cg-field" placeholder="e.g. Miami Weekend" /></label><label className="grid gap-2 text-sm font-medium">Destination<input required maxLength={160} value={form.destination} onChange={(event) => setForm({ ...form, destination: event.target.value })} className="cg-field" placeholder="e.g. Miami, Florida" /></label><label className="grid gap-2 text-sm font-medium">Start date<input type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} className="cg-field" /></label><label className="grid gap-2 text-sm font-medium">End date<input type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} className="cg-field" /></label></div>{formError && <p className="text-sm text-destructive" role="alert">{formError}</p>}<div className="flex flex-wrap justify-end gap-3"><Button type="button" variant="ghost" onClick={() => setShowCreateForm(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Creating...' : 'Create trip'}</Button></div></form>}
    <section className="mt-8 grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(340px,0.72fr)]" aria-labelledby="trips-heading"><div className="space-y-5"><div className="flex items-center justify-between gap-4"><div><p className="cg-label">Your rooms</p><h2 id="trips-heading" className="mt-2 text-xl font-semibold tracking-[-0.04em]">{trips.length > 0 ? `${trips.length} saved trip${trips.length === 1 ? '' : 's'}` : 'No saved trips yet'}</h2></div><StatusPill tone={tripQuery.status === 'error' ? 'muted' : 'success'} icon={<span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />}>{tripQuery.status === 'error' ? 'Unavailable' : isSignedIn ? 'DeepSpace records' : 'Signed out'}</StatusPill></div>{tripQuery.status === 'error' ? <Notice title="Trips could not load" tone="muted">Refresh the page and try again. Your private constraints are not part of this shared trip query.</Notice> : trips.length === 0 ? <EmptyState title={isSignedIn ? 'Your first room starts here' : 'Sign in to see your rooms'}>{isSignedIn ? 'Create a trip to begin an organizer-owned room. Members will be added through a later invite flow.' : 'The public sandbox does not read or write real trip records.'}</EmptyState> : trips.map((trip) => <article key={trip.recordId} className="cg-feature-card"><div className="flex flex-wrap items-start justify-between gap-5"><div><StatusPill tone="gold" icon={<MapPin className="h-3 w-3" aria-hidden="true" />}>{trip.data.destination}</StatusPill><h3 className="mt-5 text-2xl font-semibold tracking-[-0.05em]">{trip.data.name}</h3><p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">{trip.data.startDate && trip.data.endDate ? `${trip.data.startDate} to ${trip.data.endDate}` : 'Dates to be decided'} · Organizer-owned room</p></div><StatusPill tone="muted">{trip.data.status}</StatusPill></div><div className="mt-8 grid gap-3 sm:grid-cols-3"><Metric label="Progress" value="01/04" detail="trip created" tone="indigo" /><Metric label="Shortlist" value="00" detail="options to add" /><Metric label="Readiness" value="01" detail="organizer only" tone="success" /></div><div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5"><span className="inline-flex items-center gap-2 text-sm text-muted-foreground"><Layers3 className="h-4 w-4 text-info" aria-hidden="true" />Curate the finite shortlist</span><Button variant="secondary" size="sm" onClick={() => { setOptionTripId(optionTripId === trip.recordId ? null : trip.recordId); setOptionMessage(null) }}><CirclePlus className="h-3.5 w-3.5" aria-hidden="true" />{optionTripId === trip.recordId ? 'Close option form' : 'Add option'}</Button></div>{optionTripId === trip.recordId && <form className="mt-5 grid gap-4 rounded-xl border border-border bg-background/45 p-4" onSubmit={handleCreateOption} aria-labelledby={`option-heading-${trip.recordId}`}><div><p className="cg-label">Organizer-only curation</p><h4 id={`option-heading-${trip.recordId}`} className="mt-2 text-base font-semibold">Add one shared option</h4><p className="mt-1 text-sm text-muted-foreground">Group cost is stored as integer cents. Scores describe the option, not a member.</p></div><div className="grid gap-4 md:grid-cols-2"><label className="grid gap-2 text-sm font-medium">Category<select className="cg-field" value={optionForm.kind} onChange={(event) => setOptionForm({ ...optionForm, kind: event.target.value as CreateOptionForm['kind'] })}><option value="accommodation">Accommodation</option><option value="transport">Transport</option><option value="activity">Activity</option></select></label><label className="grid gap-2 text-sm font-medium">Title<input required maxLength={160} className="cg-field" value={optionForm.title} onChange={(event) => setOptionForm({ ...optionForm, title: event.target.value })} placeholder="e.g. Little Havana stay" /></label><label className="grid gap-2 text-sm font-medium md:col-span-2">Description<textarea required maxLength={1000} className="cg-field min-h-24" value={optionForm.description} onChange={(event) => setOptionForm({ ...optionForm, description: event.target.value })} placeholder="What makes this option distinct?" /></label><label className="grid gap-2 text-sm font-medium">Group cost in dollars<input required min="0" step="0.01" inputMode="decimal" type="number" className="cg-field" value={optionForm.groupCost} onChange={(event) => setOptionForm({ ...optionForm, groupCost: event.target.value })} placeholder="1200.00" /></label><label className="grid gap-2 text-sm font-medium">Price note<input required maxLength={500} className="cg-field" value={optionForm.inclusivePriceDescription} onChange={(event) => setOptionForm({ ...optionForm, inclusivePriceDescription: event.target.value })} /></label><fieldset className="grid gap-3 md:col-span-2"><legend className="text-sm font-medium">Option attributes, from 1 to 10</legend><div className="grid gap-4 sm:grid-cols-3"><label className="grid gap-2 text-sm text-muted-foreground">Comfort<input required min="1" max="10" step="1" type="number" className="cg-field" value={optionForm.comfort} onChange={(event) => setOptionForm({ ...optionForm, comfort: event.target.value })} /></label><label className="grid gap-2 text-sm text-muted-foreground">Convenience<input required min="1" max="10" step="1" type="number" className="cg-field" value={optionForm.convenience} onChange={(event) => setOptionForm({ ...optionForm, convenience: event.target.value })} /></label><label className="grid gap-2 text-sm text-muted-foreground">Experience<input required min="1" max="10" step="1" type="number" className="cg-field" value={optionForm.experience} onChange={(event) => setOptionForm({ ...optionForm, experience: event.target.value })} /></label></div></fieldset></div>{optionMessage && <p className={optionMessage.includes('saved') ? 'text-sm text-success' : 'text-sm text-destructive'} role={optionMessage.includes('saved') ? 'status' : 'alert'}>{optionMessage}</p>}<div className="flex justify-end"><Button type="submit" disabled={optionSaving}>{optionSaving ? 'Saving option...' : 'Save option'}</Button></div></form>}</article>)}</div><aside className="space-y-5"><div className="cg-card-surface"><div className="flex items-center justify-between gap-4"><div><p className="cg-label">Room pulse</p><h2 className="mt-2 text-lg font-semibold tracking-[-0.04em]">Private by default.</h2></div><Users className="h-5 w-5 text-success" aria-hidden="true" /></div><div className="mt-4"><ReadinessRow name={isSignedIn ? greeting : 'Signed-out visitor'} status={isSignedIn ? 'Organizer' : 'No access'} tone={isSignedIn ? 'success' : 'muted'} /></div><div className="mt-4 border-t border-border pt-4"><ActionHint>Private inputs stay owner-scoped</ActionHint></div></div><div className="cg-card-surface"><p className="cg-label">What comes next</p><h2 className="mt-2 text-lg font-semibold tracking-[-0.04em]">Build the room together.</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Next, organizers will add curated options and invite three to five members. No bookings or fabricated prices are attached.</p><div className="mt-5 space-y-1 border-t border-border pt-4"><DetailLine label="Current stage" value="Trip setup" icon={<Sparkles className="h-3.5 w-3.5 text-info" aria-hidden="true" />} /><DetailLine label="Private data" value="Not shared" icon={<LockKeyhole className="h-3.5 w-3.5 text-success" aria-hidden="true" />} /></div></div><EmptyState title="The Miami sandbox is public">It uses synthetic data only. Real rooms on this page come from authorized DeepSpace records.</EmptyState></aside></section>
  </div></div>
}

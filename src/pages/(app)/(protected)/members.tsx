import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Users } from 'lucide-react'
import { Eyebrow, EmptyState, Notice, StatusPill, Button } from '../../../components/common-ground'
import { invokeAction } from '../../../lib/action-client'

interface Member { readonly userId: string; readonly name: string; readonly role: 'organizer' | 'member'; readonly status: string }
interface Invite { readonly invitationId: string; readonly email: string; readonly status: string; readonly expiresAt: string }
interface Overview { readonly members: readonly Member[]; readonly activeMemberCount: number; readonly pendingInvites?: readonly Invite[] }
export default function MembersPage() {
  const [params] = useSearchParams()
  const tripId = params.get('tripId') ?? ''
  const [overview, setOverview] = useState<Overview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  useEffect(() => { if (!tripId) return; void invokeAction<Overview>('getTripOverview', { tripId }).then(setOverview).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Members could not load')) }, [tripId])
  async function revoke(invitationId: string) {
    setRevokingId(invitationId)
    setMessage(null)
    try {
      await invokeAction('revokeInvite', { tripId, invitationId })
      setOverview((current) => current ? { ...current, pendingInvites: current.pendingInvites?.filter((invite) => invite.invitationId !== invitationId) } : current)
      setMessage('Invitation revoked.')
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Invitation could not be revoked')
    } finally {
      setRevokingId(null)
    }
  }
  return <div className="cg-app-page"><div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 lg:py-14"><Link to="/home" className="cg-button cg-button-ghost cg-button-sm">Back to My trips</Link><div className="mt-10"><Eyebrow icon={<Users className="h-3.5 w-3.5" aria-hidden="true" />}>Group room</Eyebrow><h1 className="mt-4 text-4xl font-semibold tracking-[-0.06em]">Members and readiness.</h1><p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">The room shows membership and safe status only. Private budgets and preference weights never appear here.</p></div><div className="cg-card-surface mt-8">{message && <div className="mb-5"><Notice title="Invitation update" tone={message.includes('could not') ? 'muted' : 'success'}>{message}</Notice></div>}{error ? <Notice title="Members could not load" tone="muted">{error}</Notice> : !overview ? <p className="text-sm text-muted-foreground" aria-busy="true">Loading authorized members...</p> : overview.members.length === 0 ? <EmptyState title="No active members visible">Open this page from an authorized trip room.</EmptyState> : <><div className="space-y-1">{overview.members.map((member) => <div key={member.userId} className="flex items-center justify-between border-b border-border py-4 last:border-b-0"><div><p className="font-medium">{member.name}</p><p className="text-sm text-muted-foreground">Safe membership status</p></div><StatusPill tone={member.role === 'organizer' ? 'gold' : 'success'}>{member.role}</StatusPill></div>)}</div>{overview.pendingInvites && <div className="mt-6 border-t border-border pt-5"><p className="cg-label">Pending invites</p>{overview.pendingInvites.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No pending invites.</p> : overview.pendingInvites.map((invite) => <div key={invite.invitationId} className="flex items-center justify-between gap-3 border-b border-border py-3 last:border-b-0"><div><p className="text-sm font-medium">{invite.email}</p><p className="text-xs text-muted-foreground">Expires {invite.expiresAt}</p></div><div className="flex items-center gap-2"><StatusPill tone="muted">{invite.status}</StatusPill><Button variant="ghost" size="sm" disabled={revokingId === invite.invitationId} onClick={() => void revoke(invite.invitationId)}>{revokingId === invite.invitationId ? 'Revoking...' : 'Revoke'}</Button></div></div>)}</div>}</>}</div></div></div>
}

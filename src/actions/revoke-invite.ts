import type { ActionHandler } from 'deepspace/worker'
import { requireActiveTripMember } from '../server/trip-access.js'
import type { Env } from '../../worker.js'

interface RevokeInviteInput { readonly tripId?: unknown; readonly invitationId?: unknown }
interface InvitationRow extends Record<string, unknown> { readonly tripId?: unknown; readonly status?: unknown }

export const revokeInviteAction: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const input = params as RevokeInviteInput
  if (typeof input.tripId !== 'string' || typeof input.invitationId !== 'string') return { success: false as const, error: 'tripId and invitationId are required' }
  const access = await requireActiveTripMember(tools, userId, input.tripId)
  if (!access.ok) return { success: false, error: access.error }
  if (access.membership.role !== 'organizer') return { success: false, error: 'Organizer access is required to revoke invites' }
  const invitation = await tools.get<InvitationRow>('invitations', input.invitationId)
  if (!invitation.success || invitation.data.record.data.tripId !== input.tripId) return { success: false, error: 'Invitation was not found in this room' }
  if (invitation.data.record.data.status !== 'pending') return { success: false, error: 'Only pending invites can be revoked' }
  const update = await tools.update('invitations', input.invitationId, { status: 'revoked' })
  if (!update.success) return { success: false, error: 'Invitation could not be revoked' }
  return { success: true, data: { invitationId: input.invitationId, status: 'revoked' } }
}

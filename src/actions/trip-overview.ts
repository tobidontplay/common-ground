import type { ActionHandler } from 'deepspace/worker'
import { requireActiveTripMember } from '../server/trip-access.js'
import type { Env } from '../../worker.js'

interface MemberRow extends Record<string, unknown> { readonly userId?: unknown; readonly role?: unknown; readonly status?: unknown }
interface InviteRow extends Record<string, unknown> { readonly email?: unknown; readonly status?: unknown; readonly expiresAt?: unknown }
interface UserRow extends Record<string, unknown> { readonly name?: unknown; readonly email?: unknown; readonly imageUrl?: unknown }

export const getTripOverviewAction: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const tripId = params.tripId
  if (typeof tripId !== 'string' || tripId.trim().length === 0) return { success: false as const, error: 'tripId is required' }
  const access = await requireActiveTripMember(tools, userId, tripId)
  if (!access.ok) return { success: false, error: access.error }
  const members = await tools.query<MemberRow>('trip_members', { where: { tripId, status: 'active' }, limit: 6 })
  if (!members.success) return { success: false, error: 'Trip members could not be loaded' }
  const safeMembers = await Promise.all(members.data.records.map(async (record) => {
    const memberId = typeof record.data.userId === 'string' ? record.data.userId : 'unknown'
    const profile = await tools.get<UserRow>('users', memberId)
    const profileData = profile.success ? profile.data.record.data : {}
    return {
      userId: memberId,
      name: typeof profileData.name === 'string' && profileData.name.trim() ? profileData.name : memberId,
      role: record.data.role === 'organizer' ? 'organizer' : 'member',
      status: 'active' as const,
    }
  }))
  const base = { tripId, activeMemberCount: safeMembers.length, members: safeMembers }
  if (access.membership.role !== 'organizer') return { success: true, data: base }
  const invites = await tools.query<InviteRow>('invitations', { where: { tripId, status: 'pending' }, limit: 6 })
  if (!invites.success) return { success: false, error: 'Pending invites could not be loaded' }
  return {
    success: true,
    data: {
      ...base,
      pendingInvites: invites.data.records.map((record) => ({ invitationId: record.recordId, email: record.data.email, status: 'pending', expiresAt: record.data.expiresAt })),
    },
  }
}

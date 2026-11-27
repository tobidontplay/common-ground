import type { ActionHandler } from 'deepspace/worker'
import { requireActiveTripMember } from '../server/trip-access.js'
import type { Env } from '../../worker.js'

const MAX_ACTIVE_MEMBERS = 6
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000

interface CreateInviteInput {
  readonly tripId?: unknown
  readonly email?: unknown
}

interface RedeemInviteInput {
  readonly token?: unknown
}

interface MemberRow extends Record<string, unknown> {
  readonly tripId?: unknown
  readonly userId?: unknown
  readonly role?: unknown
  readonly status?: unknown
}

interface InvitationRow extends Record<string, unknown> {
  readonly tripId?: unknown
  readonly email?: unknown
  readonly inviteTokenHash?: unknown
  readonly expiresAt?: unknown
  readonly status?: unknown
}

interface UserRow extends Record<string, unknown> {
  readonly email?: unknown
}

const SHARED_TRIP_COLLECTIONS = ['trip_members', 'trip_options', 'recommendations', 'approval_rounds'] as const

function invalidInput(error: string) {
  return { success: false as const, error }
}

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 320 ? email : null
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = ''
  bytes.forEach((byte) => { binary += String.fromCharCode(byte) })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

async function hashToken(token: string): Promise<string> {
  const bytes = new TextEncoder().encode(token)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function createToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return encodeBase64Url(bytes)
}

async function activeMembers(tools: Parameters<typeof requireActiveTripMember>[0], tripId: string) {
  return tools.query<MemberRow>('trip_members', { where: { tripId, status: 'active' }, limit: MAX_ACTIVE_MEMBERS })
}

export const createInviteAction: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const input = params as CreateInviteInput
  if (typeof input.tripId !== 'string' || input.tripId.trim().length === 0) return invalidInput('tripId is required')
  const email = normalizeEmail(input.email)
  if (!email) return invalidInput('A valid invite email is required')

  const access = await requireActiveTripMember(tools, userId, input.tripId)
  if (!access.ok) return { success: false, error: access.error }
  if (access.membership.role !== 'organizer') return invalidInput('Organizer access is required to invite members')

  const members = await activeMembers(tools, input.tripId)
  if (!members.success) return { success: false, error: 'Active trip members could not be loaded' }
  if (members.data.records.length >= MAX_ACTIVE_MEMBERS) return invalidInput('This trip is full at six active members')

  const token = createToken()
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS).toISOString()
  const invitation = await tools.create('invitations', {
    tripId: input.tripId,
    ownerId: userId,
    email,
    inviteTokenHash: await hashToken(token),
    status: 'pending',
    expiresAt,
  })
  if (!invitation.success) return { success: false, error: 'An active invite for this address may already exist' }
  return { success: true, data: { invitationId: invitation.data.recordId, inviteToken: token, expiresAt } }
}

export const redeemInviteAction: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const input = params as RedeemInviteInput
  if (typeof input.token !== 'string' || input.token.trim().length < 32) return invalidInput('A valid invite token is required')
  const tokenHash = await hashToken(input.token.trim())
  const invitation = await tools.query<InvitationRow>('invitations', { where: { inviteTokenHash: tokenHash, status: 'pending' }, limit: 1 })
  if (!invitation.success) return { success: false, error: 'Invite lookup failed' }
  const inviteRecord = invitation.data.records[0]
  const invite = inviteRecord?.data
  if (!inviteRecord || typeof invite?.tripId !== 'string' || typeof invite.email !== 'string' || typeof invite.expiresAt !== 'string') return invalidInput('This invite is invalid, revoked, or already used')
  if (Date.parse(invite.expiresAt) <= Date.now()) return invalidInput('This invite has expired')

  const user = await tools.get<UserRow>('users', userId)
  if (!user.success || typeof user.data.record.data.email !== 'string') return { success: false, error: 'Your account profile could not be verified' }
  if (user.data.record.data.email.trim().toLowerCase() !== invite.email) return invalidInput('This invite was issued for a different email address')

  const existing = await tools.query<MemberRow>('trip_members', { where: { tripId: invite.tripId, userId }, limit: 1 })
  if (!existing.success) return { success: false, error: 'Membership lookup failed' }
  if (existing.data.records.some((record) => record.data.status === 'active')) return invalidInput('You are already an active member of this trip')

  const members = await activeMembers(tools, invite.tripId)
  if (!members.success) return { success: false, error: 'Active trip members could not be loaded' }
  if (members.data.records.length >= MAX_ACTIVE_MEMBERS) return invalidInput('This trip is full at six active members')
  const collaborators = members.data.records
    .map((record) => record.data.userId)
    .filter((memberId): memberId is string => typeof memberId === 'string')
  if (!collaborators.includes(userId)) collaborators.push(userId)

  const membership = existing.data.records[0]
  const membershipWrite = membership
    ? await tools.update('trip_members', membership.recordId, { collaborators, role: 'member', status: 'active', joinedAt: new Date().toISOString() })
    : await tools.create('trip_members', { tripId: invite.tripId, userId, collaborators, role: 'member', status: 'active', joinedAt: new Date().toISOString() })
  if (!membershipWrite.success) return { success: false, error: 'Membership could not be created' }

  const trip = await tools.get<Record<string, unknown>>('trips', invite.tripId)
  if (!trip.success) return { success: false, error: 'Trip could not be updated' }
  const tripCollaborators = Array.isArray(trip.data.record.data.collaborators)
    ? trip.data.record.data.collaborators.filter((value): value is string => typeof value === 'string')
    : collaborators
  if (!tripCollaborators.includes(userId)) tripCollaborators.push(userId)
  const tripUpdate = await tools.update('trips', invite.tripId, { collaborators: tripCollaborators })
  if (!tripUpdate.success) return { success: false, error: 'Trip collaborators could not be updated' }
  for (const collection of SHARED_TRIP_COLLECTIONS) {
    const sharedRows = await tools.query<Record<string, unknown>>(collection, { where: { tripId: invite.tripId }, limit: 100 })
    if (!sharedRows.success) return { success: false, error: 'Trip sharing could not be updated' }
    for (const record of sharedRows.data.records) {
      const current = Array.isArray(record.data.collaborators)
        ? record.data.collaborators.filter((value): value is string => typeof value === 'string')
        : []
      const next = current.includes(userId) ? current : [...current, userId]
      const updated = await tools.update(collection, record.recordId, { collaborators: next })
      if (!updated.success) return { success: false, error: 'Trip sharing could not be updated' }
    }
  }
  const invitationUpdate = await tools.update('invitations', inviteRecord.recordId, { status: 'accepted' })
  if (!invitationUpdate.success) return { success: false, error: 'Invite status could not be finalized' }
  return { success: true, data: { tripId: invite.tripId, membershipId: membershipWrite.data.recordId } }
}

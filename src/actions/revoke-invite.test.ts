import { describe, expect, it, vi } from 'vitest'
import type { ActionTools } from 'deepspace/worker'
import { revokeInviteAction } from './revoke-invite.js'

function context(params: Record<string, unknown>, tools: ActionTools) {
  return { userId: 'alice', params, tools, env: {} as never, callerJwt: 'test-token' }
}

function toolsFor(role: 'organizer' | 'member' = 'organizer', status = 'pending') {
  return {
    query: vi.fn(async () => ({ success: true as const, data: { records: [{ recordId: 'm1', data: { tripId: 'trip-1', userId: 'alice', role, status: 'active' } }], count: 1 } })),
    get: vi.fn(async () => ({ success: true as const, data: { record: { recordId: 'invite-1', data: { tripId: 'trip-1', status } } } })),
    update: vi.fn(async () => ({ success: true as const, data: { recordId: 'invite-1' } })),
  } as unknown as ActionTools & { get: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> }
}

describe('revokeInviteAction', () => {
  it('revokes a pending invite for an organizer', async () => {
    const tools = toolsFor()
    const result = await revokeInviteAction(context({ tripId: 'trip-1', invitationId: 'invite-1' }, tools))
    expect(result).toEqual({ success: true, data: { invitationId: 'invite-1', status: 'revoked' } })
    expect(tools.update).toHaveBeenCalledWith('invitations', 'invite-1', { status: 'revoked' })
  })

  it('rejects a member and an already accepted invite', async () => {
    const member = await revokeInviteAction(context({ tripId: 'trip-1', invitationId: 'invite-1' }, toolsFor('member')))
    expect(member).toEqual({ success: false, error: 'Organizer access is required to revoke invites' })
    const accepted = await revokeInviteAction(context({ tripId: 'trip-1', invitationId: 'invite-1' }, toolsFor('organizer', 'accepted')))
    expect(accepted).toEqual({ success: false, error: 'Only pending invites can be revoked' })
  })
})

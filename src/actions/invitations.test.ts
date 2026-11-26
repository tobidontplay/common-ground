import { describe, expect, it, vi } from 'vitest'
import type { ActionTools } from 'deepspace/worker'
import { createInviteAction, redeemInviteAction } from './invitations.js'

function context(userId: string, params: Record<string, unknown>, tools: ActionTools) {
  return { userId, params, tools, env: {} as never, callerJwt: 'test-token' }
}

function organizerTools() {
  return {
    query: vi.fn(async (collection: string) => collection === 'trip_members'
      ? { success: true as const, data: { records: [{ recordId: 'm1', data: { tripId: 'trip-1', userId: 'alice', role: 'organizer', status: 'active' } }], count: 1 } }
      : { success: true as const, data: { records: [], count: 0 } }),
    create: vi.fn(async () => ({ success: true as const, data: { recordId: 'invite-1' } })),
  } as unknown as ActionTools & { query: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> }
}

describe('createInviteAction', () => {
  it('returns a raw token while storing only its hash', async () => {
    const tools = organizerTools()
    const result = await createInviteAction(context('alice', { tripId: 'trip-1', email: 'friend@example.com' }, tools))
    expect(result.success).toBe(true)
    if (!result.success) return
    const data = result.data as { inviteToken: string; inviteTokenHash?: string }
    expect(data.inviteToken).toEqual(expect.any(String))
    expect(data.inviteTokenHash).toBeUndefined()
    expect(tools.create).toHaveBeenCalledWith('invitations', expect.objectContaining({ email: 'friend@example.com', status: 'pending' }))
    expect(tools.create.mock.calls[0]?.[1].inviteTokenHash).not.toBe(data.inviteToken)
  })

  it('rejects regular members and invalid addresses', async () => {
    const tools = organizerTools()
    const invalid = await createInviteAction(context('alice', { tripId: 'trip-1', email: 'not-an-email' }, tools))
    expect(invalid).toEqual({ success: false, error: 'A valid invite email is required' })
    const memberTools = organizerTools()
    memberTools.query.mockImplementation(async (collection: string) => collection === 'trip_members'
      ? { success: true as const, data: { records: [{ recordId: 'm1', data: { tripId: 'trip-1', userId: 'alice', role: 'member', status: 'active' } }], count: 1 } }
      : { success: true as const, data: { records: [], count: 0 } })
    const memberResult = await createInviteAction(context('alice', { tripId: 'trip-1', email: 'friend@example.com' }, memberTools))
    expect(memberResult).toEqual({ success: false, error: 'Organizer access is required to invite members' })
  })
})

describe('redeemInviteAction', () => {
  it('rejects malformed tokens before any lookup', async () => {
    const tools = organizerTools()
    const result = await redeemInviteAction(context('bob', { token: 'short' }, tools))
    expect(result).toEqual({ success: false, error: 'A valid invite token is required' })
    expect(tools.query).not.toHaveBeenCalled()
  })
})

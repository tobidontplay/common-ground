import { describe, expect, it, vi } from 'vitest'
import type { ActionTools } from 'deepspace/worker'
import { getTripOverviewAction } from './trip-overview.js'

function context(userId: string, tools: ActionTools) { return { userId, params: { tripId: 'trip-1' }, tools, env: {} as never, callerJwt: 'test-token' } }

function toolsFor(role: 'organizer' | 'member') {
  return {
    query: vi.fn(async (collection: string) => collection === 'trip_members'
      ? { success: true as const, data: { records: [{ recordId: 'm1', data: { tripId: 'trip-1', userId: 'alice', role, status: 'active' } }], count: 1 } }
      : { success: true as const, data: { records: [{ recordId: 'i1', data: { email: 'bob@example.com', status: 'pending', expiresAt: '2026-12-01T00:00:00Z' } }], count: 1 } }),
    get: vi.fn(async () => ({ success: true as const, data: { record: { recordId: 'alice', data: { name: 'Alice' } } } })),
  } as unknown as ActionTools
}

describe('getTripOverviewAction', () => {
  it('returns safe members and pending invites only to an organizer', async () => {
    const result = await getTripOverviewAction(context('alice', toolsFor('organizer')))
    expect(result).toMatchObject({ success: true, data: { activeMemberCount: 1, pendingInvites: [{ email: 'bob@example.com', status: 'pending' }] } })
  })

  it('does not return invite data to a regular member', async () => {
    const result = await getTripOverviewAction(context('alice', toolsFor('member')))
    expect(result).toMatchObject({ success: true, data: { activeMemberCount: 1 } })
    if (result.success) expect(result.data).not.toHaveProperty('pendingInvites')
  })
})

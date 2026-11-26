import { describe, expect, it, vi } from 'vitest'
import type { ActionTools } from 'deepspace/worker'
import { createOptionAction } from './create-option.js'

function context(userId: string, params: Record<string, unknown>, tools: ActionTools) {
  return { userId, params, tools, env: {} as never, callerJwt: 'test-token' }
}

const validParams = {
  tripId: 'trip-1',
  optionKey: 'stay-little-havana',
  kind: 'accommodation',
  title: 'Little Havana stay',
  description: 'A fictional curated stay near the neighborhood core.',
  groupCostCents: 120000,
  inclusivePriceDescription: 'Estimated group price, not a live quote',
  comfort: 8,
  convenience: 7,
  experience: 9,
}

function toolsFor(role: 'organizer' | 'member' = 'organizer') {
  return {
    query: vi.fn(async (collection: string) => collection === 'trip_members'
      ? { success: true as const, data: { records: [{ recordId: 'membership-1', data: { tripId: 'trip-1', userId: 'alice', role, status: 'active' } }], count: 1 } }
      : { success: true as const, data: { records: [], count: 0 } }),
    create: vi.fn(async () => ({ success: true as const, data: { recordId: 'option-1' } })),
  } as unknown as ActionTools & { query: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> }
}

describe('createOptionAction', () => {
  it('allows an organizer and shares only with active members', async () => {
    const tools = toolsFor()
    const result = await createOptionAction(context('alice', validParams, tools))
    expect(result).toEqual({ success: true, data: { optionId: 'option-1', tripId: 'trip-1', optionKey: 'stay-little-havana' } })
    expect(tools.create).toHaveBeenCalledWith('trip_options', expect.objectContaining({ ownerId: 'alice', collaborators: ['alice'], status: 'active' }))
  })

  it('rejects a regular member before creating a shared option', async () => {
    const tools = toolsFor('member')
    const result = await createOptionAction(context('alice', validParams, tools))
    expect(result).toEqual({ success: false, error: 'Organizer access is required to add trip options' })
    expect(tools.create).not.toHaveBeenCalled()
  })

  it('rejects malformed scores and prices before reading membership', async () => {
    const tools = toolsFor()
    const result = await createOptionAction(context('alice', { ...validParams, groupCostCents: 120000.5, comfort: 11 }, tools))
    expect(result).toEqual({ success: false, error: 'groupCostCents must be a non-negative integer' })
    expect(tools.query).not.toHaveBeenCalled()
  })
})

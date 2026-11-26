import { describe, expect, it, vi } from 'vitest'
import { createTripAction } from './create-trip.js'
import type { ActionTools } from 'deepspace/worker'

function context(userId: string, params: Record<string, unknown>, tools: ActionTools) {
  return { userId, params, tools, env: {} as never, callerJwt: 'test-token' }
}

function fakeTools(overrides: Partial<ActionTools> = {}): ActionTools {
  return {
    create: vi.fn(async (collection: string) => ({ success: true as const, data: { recordId: collection === 'trips' ? 'trip-1' : 'member-1' } })),
    update: vi.fn(),
    remove: vi.fn(async () => ({ success: true as const, data: { recordId: 'trip-1' } })),
    get: vi.fn(),
    query: vi.fn(),
    integration: vi.fn(),
    registerUser: vi.fn(),
    ...overrides,
  } as unknown as ActionTools
}

describe('createTripAction', () => {
  it('creates a trip and organizer membership from the verified caller', async () => {
    const tools = fakeTools()
    const result = await createTripAction(context('alice', {
      name: 'Miami Weekend',
      destination: 'Miami, Florida',
      startDate: '2026-05-16',
      endDate: '2026-05-19',
    }, tools))

    expect(result).toEqual({ success: true, data: { tripId: 'trip-1', membershipId: 'member-1' } })
    expect(tools.create).toHaveBeenNthCalledWith(1, 'trips', expect.objectContaining({ ownerId: 'alice', collaborators: ['alice'] }))
    expect(tools.create).toHaveBeenNthCalledWith(2, 'trip_members', expect.objectContaining({ userId: 'alice', role: 'organizer', status: 'active' }))
  })

  it('rejects invalid dates before writing anything', async () => {
    const tools = fakeTools()
    const result = await createTripAction(context('alice', { name: 'Trip', destination: 'Somewhere', endDate: 'not-a-date' }, tools))
    expect(result).toEqual({ success: false, error: 'endDate must be a valid date' })
    expect(tools.create).not.toHaveBeenCalled()
  })

  it('cleans up the trip if membership setup fails', async () => {
    const tools = fakeTools({
      create: vi.fn(async (collection: string) => collection === 'trips'
        ? { success: true as const, data: { recordId: 'trip-1' } }
        : { success: false as const, error: 'duplicate' }),
    })
    const result = await createTripAction(context('alice', { name: 'Trip', destination: 'Somewhere' }, tools))
    expect(result).toEqual({ success: false, error: 'Trip could not finish setting up its organizer membership' })
    expect(tools.remove).toHaveBeenCalledWith('trips', 'trip-1')
  })
})

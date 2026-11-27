import { describe, expect, it, vi } from 'vitest'
import type { ActionTools } from 'deepspace/worker'
import { generateRecommendationAction } from './generate-recommendation.js'

function context(tools: ActionTools, userId = 'alice') {
  return { userId, params: { tripId: 'trip-1' }, tools, env: {} as never, callerJwt: 'test-token' }
}

function toolsFor() {
  const records = {
    recommendations: [],
    trip_members: [
      { recordId: 'm1', data: { tripId: 'trip-1', userId: 'alice', role: 'organizer', status: 'active' } },
      { recordId: 'm2', data: { tripId: 'trip-1', userId: 'bob', role: 'member', status: 'active' } },
      { recordId: 'm3', data: { tripId: 'trip-1', userId: 'carol', role: 'member', status: 'active' } },
    ],
    trip_options: [
      { recordId: 'stay', data: { tripId: 'trip-1', kind: 'accommodation', title: 'Stay', description: 'Stay', groupCostCents: 60000, inclusivePriceDescription: 'Estimate', comfort: 8, convenience: 8, experience: 8 } },
      { recordId: 'ride', data: { tripId: 'trip-1', kind: 'transport', title: 'Ride', description: 'Ride', groupCostCents: 30000, inclusivePriceDescription: 'Estimate', comfort: 8, convenience: 8, experience: 8 } },
      { recordId: 'sail', data: { tripId: 'trip-1', kind: 'activity', title: 'Sail', description: 'Sail', groupCostCents: 30000, inclusivePriceDescription: 'Estimate', comfort: 8, convenience: 8, experience: 8 } },
    ],
    private_constraints: [
      { recordId: 'c1', data: { tripId: 'trip-1', userId: 'alice', maxBudgetCents: 40000, comfortWeight: 34, convenienceWeight: 33, experienceWeight: 33, updatedAt: '2026-11-01T00:00:00Z' } },
      { recordId: 'c2', data: { tripId: 'trip-1', userId: 'bob', maxBudgetCents: 40000, comfortWeight: 34, convenienceWeight: 33, experienceWeight: 33, updatedAt: '2026-11-01T00:00:00Z' } },
      { recordId: 'c3', data: { tripId: 'trip-1', userId: 'carol', maxBudgetCents: 40000, comfortWeight: 34, convenienceWeight: 33, experienceWeight: 33, updatedAt: '2026-11-01T00:00:00Z' } },
    ],
  }
  return {
    query: vi.fn(async (collection: keyof typeof records) => ({ success: true as const, data: { records: records[collection], count: records[collection].length } })),
    create: vi.fn(async () => ({ success: true as const, data: { recordId: 'recommendation-1' } })),
  } as unknown as ActionTools
}

describe('generateRecommendationAction', () => {
  it('reads private constraints server-side and persists only a safe recommendation', async () => {
    const tools = toolsFor()
    const result = await generateRecommendationAction(context(tools))
    expect(result).toMatchObject({ success: true, data: { status: 'current' } })
    expect(tools.create).toHaveBeenCalledWith('recommendations', expect.objectContaining({ tripId: 'trip-1', status: 'current' }))
    const persisted = (tools.create as ReturnType<typeof vi.fn>).mock.calls[0]?.[1] as Record<string, unknown>
    expect(persisted).not.toHaveProperty('privateConstraints')
    expect(persisted).not.toHaveProperty('budgets')
  })

  it('denies an unrelated user before reading any private rows', async () => {
    const tools = {
      query: vi.fn(async () => ({ success: true as const, data: { records: [], count: 0 } })),
    } as unknown as ActionTools
    const result = await generateRecommendationAction(context(tools, 'outsider'))
    expect(result).toEqual({ success: false, error: 'Active trip membership is required' })
    expect(tools.query).toHaveBeenCalledTimes(1)
  })
})

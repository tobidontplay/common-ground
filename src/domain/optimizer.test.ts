import { describe, expect, it } from 'vitest'
import {
  optimizeTrip,
  OptimizerInputError,
  type OptimizeTripInput,
} from './optimizer'
import type { ComponentCatalog, PrivateUserConstraints, TripId } from './trips'

const tripId = 'trip-1' as TripId

function option(id: string, kind: 'accommodation' | 'transport' | 'activity', cost: number, attributes = { comfort: 7, convenience: 7, experience: 7 }) {
  return {
    id,
    tripId: 'trip-1',
    kind,
    title: id,
    description: id + ' description',
    groupCostCents: cost,
    inclusivePriceDescription: 'Estimated group price.',
    attributes,
  }
}

function constraint(userId: string, budget: number, weights = { comfort: 34, convenience: 33, experience: 33 }) {
  return {
    tripId: 'trip-1',
    userId,
    maxBudgetCents: budget,
    weights,
    updatedAt: '2026-01-01T00:00:00Z',
  }
}

function catalog(overrides: Partial<{ accommodations: unknown[]; transports: unknown[]; activities: unknown[] }> = {}): ComponentCatalog {
  return {
    accommodations: (overrides.accommodations ?? [option('stay-a', 'accommodation', 5000)]) as never,
    transports: (overrides.transports ?? [option('ride-a', 'transport', 3000)]) as never,
    activities: (overrides.activities ?? [option('activity-a', 'activity', 2000)]) as never,
  }
}

function input(overrides: Partial<OptimizeTripInput> = {}): OptimizeTripInput {
  return {
    tripId,
    catalog: catalog(),
    privateConstraints: [
      constraint('user-a', 3334),
      constraint('user-b', 3334),
      constraint('user-c', 3334),
    ] as unknown as readonly PrivateUserConstraints[],
    ...overrides,
  }
}

function expectOptimizerError(run: () => unknown, code: OptimizerInputError['code']) {
  expect(run).toThrowError(OptimizerInputError)
  try {
    run()
  } catch (error) {
    expect(error).toMatchObject({ code })
  }
}

describe('optimizeTrip input safety', () => {
  it('accepts the exact conservative budget boundary and rejects one cent over', () => {
    const exact = optimizeTrip(input({
      catalog: catalog({
        accommodations: [option('stay-a', 'accommodation', 5000)],
        transports: [option('ride-a', 'transport', 3000)],
        activities: [option('activity-a', 'activity', 2001)],
      }),
    }))
    expect(exact.eligibleCandidateCount).toBe(1)
    expect(exact.plans[0]?.estimatedShareCents).toBe(3334)

    const over = optimizeTrip(input({
      privateConstraints: [
        constraint('user-a', 3333),
        constraint('user-b', 3334),
        constraint('user-c', 3334),
      ] as unknown as readonly PrivateUserConstraints[],
    }))
    expect(over.eligibleCandidateCount).toBe(0)
    expect(over.plans).toEqual([])
  })

  it('rejects empty, malformed, and missing input', () => {
    expectOptimizerError(() => optimizeTrip(input({ catalog: catalog({ accommodations: [] }) })), 'missing_component_category')
    expectOptimizerError(() => optimizeTrip(input({ privateConstraints: [] as unknown as readonly PrivateUserConstraints[] })), 'invalid_input')
    expectOptimizerError(() => optimizeTrip(input({
      catalog: catalog({ activities: [option('activity-a', 'activity', 1.5)] }),
    })), 'invalid_input')
    expectOptimizerError(() => optimizeTrip(input({
      privateConstraints: [
        constraint('user-a', 1000, { comfort: 40, convenience: 30, experience: 31 }),
        constraint('user-b', 1000),
        constraint('user-c', 1000),
      ] as unknown as readonly PrivateUserConstraints[],
    })), 'invalid_input')
  })

  it('rejects duplicate component IDs instead of allowing package double-counting', () => {
    expectOptimizerError(() => optimizeTrip(input({
      catalog: catalog({
        activities: [
          option('activity-a', 'activity', 2000),
          option('activity-a', 'activity', 2000),
        ],
      }),
    })), 'invalid_input')
  })

  it('rejects two-member and seven-member inputs, while accepting the supported edges', () => {
    const two = [constraint('user-a', 10000), constraint('user-b', 10000)] as unknown as readonly PrivateUserConstraints[]
    const seven = Array.from({ length: 7 }, (_, index) => constraint('user-' + index, 10000)) as unknown as readonly PrivateUserConstraints[]
    expectOptimizerError(() => optimizeTrip(input({ privateConstraints: two })), 'invalid_input')
    expectOptimizerError(() => optimizeTrip(input({ privateConstraints: seven })), 'invalid_input')
    expect(optimizeTrip(input({ privateConstraints: Array.from({ length: 6 }, (_, index) => constraint('user-' + index, 10000)) as unknown as readonly PrivateUserConstraints[] })).candidateCount).toBe(1)
  })
})

describe('candidate enumeration', () => {
  it('enumerates singles and pairs, but never triples', () => {
    const result = optimizeTrip(input({
      catalog: catalog({
        activities: [
          option('activity-a', 'activity', 1000),
          option('activity-b', 'activity', 1000),
          option('activity-c', 'activity', 1000),
        ],
      }),
      privateConstraints: [
        constraint('user-a', 10000),
        constraint('user-b', 10000),
        constraint('user-c', 10000),
      ] as unknown as readonly PrivateUserConstraints[],
    }))
    expect(result.candidateCount).toBe(6)
    expect(result.plans.every((plan) => !plan.componentSummary.includes('activity-a / activity-b / activity-c'))).toBe(true)
  })

  it('throws when the explicit enumeration cap would truncate candidates', () => {
    expectOptimizerError(() => optimizeTrip(input({
      catalog: catalog({
        activities: [
          option('activity-a', 'activity', 1000),
          option('activity-b', 'activity', 1000),
          option('activity-c', 'activity', 1000),
        ],
      }),
      maxEnumeratedCandidates: 5,
    })), 'enumeration_cap_exceeded')
  })
})

describe('utility, fairness, and ranking', () => {
  it('calculates weighted utility from candidate scores', () => {
    const result = optimizeTrip(input({
      catalog: catalog({
        accommodations: [option('stay-a', 'accommodation', 1000, { comfort: 8, convenience: 6, experience: 10 })],
        transports: [option('ride-a', 'transport', 0, { comfort: 8, convenience: 6, experience: 10 })],
        activities: [option('activity-a', 'activity', 0, { comfort: 8, convenience: 6, experience: 10 })],
      }),
      privateConstraints: [
        constraint('user-a', 1000, { comfort: 50, convenience: 30, experience: 20 }),
        constraint('user-b', 1000, { comfort: 50, convenience: 30, experience: 20 }),
        constraint('user-c', 1000, { comfort: 50, convenience: 30, experience: 20 }),
      ] as unknown as readonly PrivateUserConstraints[],
    }))
    expect(result.plans[0]?.fairnessAdjustedScore).toBe(7.8)
    expect(result.plans[0]?.groupFitScore).toBe(78)
    expect(result.plans[0]).not.toHaveProperty('memberUtilities')
  })

  it('penalizes a high-variance plan using the fairness adjustment', () => {
    const result = optimizeTrip(input({
      catalog: catalog({
        accommodations: [
          option('stay-balanced', 'accommodation', 1000, { comfort: 7, convenience: 7, experience: 7 }),
          option('stay-uneven', 'accommodation', 1000, { comfort: 10, convenience: 5, experience: 5 }),
        ],
      }),
      privateConstraints: [
        constraint('user-a', 2000, { comfort: 100, convenience: 0, experience: 0 }),
        constraint('user-b', 2000, { comfort: 0, convenience: 0, experience: 100 }),
        constraint('user-c', 2000, { comfort: 0, convenience: 100, experience: 0 }),
      ] as unknown as readonly PrivateUserConstraints[],
      maxReturnedAlternatives: 5,
    }))
    expect(result.plans[0]?.candidateId).toContain('stay-balanced')
  })

  it('uses stable ID order when all ranking values tie', () => {
    const result = optimizeTrip(input({
      catalog: catalog({
        accommodations: [
          option('stay-a', 'accommodation', 1000),
          option('stay-b', 'accommodation', 1000),
        ],
      }),
      privateConstraints: [
        constraint('user-a', 2000),
        constraint('user-b', 2000),
        constraint('user-c', 2000),
      ] as unknown as readonly PrivateUserConstraints[],
    }))
    expect(result.plans[0]?.candidateId).toContain('stay-a')
  })

  it('returns the same result for the same unchanged input', () => {
    const first = optimizeTrip(input())
    const second = optimizeTrip(input())
    expect(second).toEqual(first)
  })
})

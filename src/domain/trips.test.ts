import { describe, expect, it } from 'vitest'
import {
  equalShareCents,
  passesConservativeBudgetCheck,
  validateApprovalRound,
  validateComponentOption,
  validatePackageProposal,
  validatePrivateUserConstraints,
  validateTrip,
} from './trips'

const trip = {
  id: 'trip-1',
  name: 'Miami Weekend',
  destination: 'Miami',
  activeMemberIds: ['user-1', 'user-2', 'user-3'],
  createdAt: '2026-01-01T00:00:00Z',
}

const accommodation = {
  id: 'stay-1',
  tripId: 'trip-1',
  kind: 'accommodation',
  title: 'Little Havana apartment',
  description: 'A fictional two-bedroom apartment.',
  groupCostCents: 120000,
  inclusivePriceDescription: 'Estimated group price including lodging fees.',
  attributes: { comfort: 8, convenience: 7, experience: 9 },
}

const transport = {
  id: 'transport-1',
  tripId: 'trip-1',
  kind: 'transport',
  title: 'Airport transfer and rail pass',
  description: 'A fictional shared transport plan.',
  groupCostCents: 36000,
  inclusivePriceDescription: 'Estimated group price including transport fees.',
  attributes: { comfort: 7, convenience: 9, experience: 6 },
}

const activity = {
  id: 'activity-1',
  tripId: 'trip-1',
  kind: 'activity',
  title: 'Sunset sail',
  description: 'A fictional group activity.',
  groupCostCents: 48000,
  inclusivePriceDescription: 'Estimated group price including activity fees.',
  attributes: { comfort: 6, convenience: 8, experience: 10 },
}

const secondActivity = {
  ...activity,
  id: 'activity-2',
  title: 'Design District walk',
  groupCostCents: 18000,
}

const catalog = {
  accommodations: [accommodation],
  transports: [transport],
  activities: [activity, secondActivity],
} as unknown as import('./trips').ComponentCatalog

describe('trip domain validation', () => {
  it('requires three through six active members', () => {
    expect(validateTrip({ ...trip, activeMemberIds: ['user-1', 'user-2'] }).ok).toBe(false)
    expect(validateTrip(trip).ok).toBe(true)
  })

  it('rejects duplicate active member IDs and invalid dates', () => {
    const result = validateTrip({
      ...trip,
      activeMemberIds: ['user-1', 'user-1', 'user-2'],
      startDate: '2026-05-20',
      endDate: '2026-05-19',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues.map((entry) => entry.path)).toEqual(expect.arrayContaining(['activeMemberIds[1]', 'endDate']))
  })
})

describe('component and package semantics', () => {
  it('accepts component attributes from 1 through 10 only', () => {
    expect(validateComponentOption(accommodation).ok).toBe(true)
    expect(validateComponentOption({ ...accommodation, attributes: { ...accommodation.attributes, comfort: 0 } }).ok).toBe(false)
    expect(validateComponentOption({ ...accommodation, attributes: { ...accommodation.attributes, experience: 11 } }).ok).toBe(false)
  })

  it('requires an atomic package to contain one stay, one transport, and one or two distinct activities', () => {
    const oneActivity = validatePackageProposal({
      id: 'package-1',
      tripId: 'trip-1',
      label: 'The Warm Current',
      accommodationId: 'stay-1',
      transportId: 'transport-1',
      activityIds: ['activity-1'],
      groupCostCents: 204000,
      inclusivePriceDescription: 'Estimated complete group price.',
      createdAt: '2026-01-01T00:00:00Z',
    }, catalog)
    expect(oneActivity.ok).toBe(true)

    const duplicateActivities = validatePackageProposal({
      id: 'package-2',
      tripId: 'trip-1',
      label: 'Invalid duplicate',
      accommodationId: 'stay-1',
      transportId: 'transport-1',
      activityIds: ['activity-1', 'activity-1'],
      groupCostCents: 204000,
      inclusivePriceDescription: 'Estimated complete group price.',
      createdAt: '2026-01-01T00:00:00Z',
    }, catalog)
    expect(duplicateActivities.ok).toBe(false)

    const doubleCounted = validatePackageProposal({
      id: 'package-3',
      tripId: 'trip-1',
      label: 'Invalid total',
      accommodationId: 'stay-1',
      transportId: 'transport-1',
      activityIds: ['activity-1'],
      groupCostCents: 204001,
      inclusivePriceDescription: 'Estimated complete group price.',
      createdAt: '2026-01-01T00:00:00Z',
    }, catalog)
    expect(doubleCounted.ok).toBe(false)
  })
})

describe('private constraints and conservative affordability', () => {
  it('requires weights to total exactly 100', () => {
    const valid = validatePrivateUserConstraints({
      tripId: 'trip-1',
      userId: 'user-1',
      maxBudgetCents: 70000,
      weights: { comfort: 40, convenience: 30, experience: 30 },
      updatedAt: '2026-01-01T00:00:00Z',
    })
    expect(valid.ok).toBe(true)
    expect(validatePrivateUserConstraints({
      ...(valid.ok ? valid.value : {}),
      weights: { comfort: 40, convenience: 30, experience: 31 },
    }).ok).toBe(false)
  })

  it('rounds equal shares upward and requires every budget to cover the share', () => {
    expect(equalShareCents(10001, 3)).toBe(3334)
    expect(passesConservativeBudgetCheck(10001, [3334, 3334, 3334])).toBe(true)
    expect(passesConservativeBudgetCheck(10001, [3334, 3334, 3333])).toBe(false)
    expect(passesConservativeBudgetCheck(10001, [3334, 3334])).toBe(false)
  })
})

describe('approval rounds', () => {
  it('requires a closed timestamp for every non-open round', () => {
    expect(validateApprovalRound({
      id: 'round-1',
      tripId: 'trip-1',
      planVersion: 'plan-v1',
      disclosure: 'private',
      status: 'open',
      openedAt: '2026-01-01T00:00:00Z',
    }).ok).toBe(true)

    expect(validateApprovalRound({
      id: 'round-2',
      tripId: 'trip-1',
      planVersion: 'plan-v1',
      disclosure: 'named',
      status: 'agreed',
      openedAt: '2026-01-01T00:00:00Z',
    }).ok).toBe(false)
  })
})

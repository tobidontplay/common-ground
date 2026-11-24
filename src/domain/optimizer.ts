/*
 * Pure recommendation ranking for Common Ground.
 *
 * Private constraints are inputs to this function only. The returned result
 * contains safe labels and aggregate facts, never member utility or budgets.
 */

import {
  type ComponentCatalog,
  type ComponentOption,
  type PrivateUserConstraints,
  type TripId,
  validateComponentOption,
  validatePrivateUserConstraints,
} from './trips'

export const DEFAULT_MAX_ENUMERATED_CANDIDATES = 1000
export const DEFAULT_MAX_RETURNED_ALTERNATIVES = 2
const MIN_ACTIVE_MEMBERS = 3
const MAX_ACTIVE_MEMBERS = 6
const SCORE_KEYS = ['comfort', 'convenience', 'experience'] as const

export type OptimizerErrorCode =
  | 'invalid_input'
  | 'missing_component_category'
  | 'enumeration_cap_exceeded'

export class OptimizerInputError extends Error {
  readonly code: OptimizerErrorCode
  readonly issues: readonly string[]

  constructor(code: OptimizerErrorCode, message: string, issues: readonly string[] = []) {
    super(message)
    this.name = 'OptimizerInputError'
    this.code = code
    this.issues = issues
  }
}

export interface OptimizeTripInput {
  readonly tripId: TripId
  readonly catalog: ComponentCatalog
  readonly privateConstraints: readonly PrivateUserConstraints[]
  readonly maxEnumeratedCandidates?: number
  readonly maxReturnedAlternatives?: number
}

export interface SafeRecommendationPlan {
  readonly candidateId: string
  readonly label: string
  readonly componentSummary: string
  readonly groupCostCents: number
  readonly estimatedShareCents: number
  readonly groupFitScore: number
  readonly fairnessAdjustedScore: number
  readonly minimumMemberUtility: number
}

export interface SafeRecommendationResult {
  readonly tripId: string
  readonly plans: readonly SafeRecommendationPlan[]
  readonly candidateCount: number
  readonly eligibleCandidateCount: number
}

interface RankedCandidate {
  readonly plan: SafeRecommendationPlan
  readonly memberUtilities: readonly number[]
  readonly exactFairnessAdjustedScore: number
  readonly exactMinimumMemberUtility: number
}

function roundScore(value: number): number {
  return Math.round(value * 100) / 100
}

function fail(code: OptimizerErrorCode, message: string, issues: readonly string[] = []): never {
  throw new OptimizerInputError(code, message, issues)
}

function assertInteger(value: unknown, path: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    fail('invalid_input', path + ' must be a non-negative integer in cents')
  }
}

function assertCatalog(catalog: ComponentCatalog): void {
  const categories: readonly [string, readonly ComponentOption[], ComponentOption['kind']][] = [
    ['accommodations', catalog?.accommodations, 'accommodation'],
    ['transports', catalog?.transports, 'transport'],
    ['activities', catalog?.activities, 'activity'],
  ]
  const allIds = new Set<string>()
  const issues: string[] = []

  for (const [name, options, expectedKind] of categories) {
    if (!Array.isArray(options) || options.length === 0) {
      fail('missing_component_category', name + ' must contain at least one option')
    }
    options.forEach((option, index) => {
      const validation = validateComponentOption(option)
      if (!validation.ok) {
        issues.push(...validation.issues.map((entry) => name + '[' + index + '].' + entry.path + ': ' + entry.message))
        return
      }
      if (validation.value.kind !== expectedKind) {
        issues.push(name + '[' + index + '].kind: expected ' + expectedKind)
      }
      if (allIds.has(validation.value.id)) {
        issues.push(name + '[' + index + '].id: duplicate component ID')
      }
      allIds.add(validation.value.id)
    })
  }

  if (issues.length > 0) fail('invalid_input', 'catalog contains invalid options', issues)
}

function assertConstraints(tripId: TripId, constraints: readonly PrivateUserConstraints[]): void {
  if (!Array.isArray(constraints) || constraints.length < MIN_ACTIVE_MEMBERS || constraints.length > MAX_ACTIVE_MEMBERS) {
    fail('invalid_input', 'privateConstraints must contain 3 through 6 active members')
  }
  const userIds = new Set<string>()
  const issues: string[] = []

  constraints.forEach((constraint, index) => {
    const validation = validatePrivateUserConstraints(constraint)
    if (!validation.ok) {
      issues.push(...validation.issues.map((entry) => 'privateConstraints[' + index + '].' + entry.path + ': ' + entry.message))
      return
    }
    if (validation.value.tripId !== tripId) issues.push('privateConstraints[' + index + '].tripId: must match the requested trip')
    if (userIds.has(validation.value.userId)) issues.push('privateConstraints[' + index + '].userId: duplicate active member')
    userIds.add(validation.value.userId)
  })

  if (issues.length > 0) fail('invalid_input', 'private constraints are invalid', issues)
}

function combinationCount(activityCount: number): number {
  return activityCount + (activityCount * (activityCount - 1)) / 2
}

function assertEnumerationCap(catalog: ComponentCatalog, maxEnumeratedCandidates: number): void {
  if (!Number.isSafeInteger(maxEnumeratedCandidates) || maxEnumeratedCandidates < 1) {
    fail('invalid_input', 'maxEnumeratedCandidates must be a positive integer')
  }
  const total = catalog.accommodations.length * catalog.transports.length * combinationCount(catalog.activities.length)
  if (!Number.isSafeInteger(total) || total > maxEnumeratedCandidates) {
    fail(
      'enumeration_cap_exceeded',
      'candidate enumeration would exceed the explicit cap',
      ['requested candidates: ' + total, 'cap: ' + maxEnumeratedCandidates],
    )
  }
}

function packageAttributes(options: readonly ComponentOption[]): ComponentOption['attributes'] {
  return SCORE_KEYS.reduce(
    (attributes, key) => ({ ...attributes, [key]: options.reduce((total, option) => total + option.attributes[key], 0) / options.length }),
    { comfort: 0, convenience: 0, experience: 0 },
  )
}

function weightedUtility(
  attributes: ComponentOption['attributes'],
  constraints: PrivateUserConstraints,
): number {
  return SCORE_KEYS.reduce((total, key) => total + attributes[key] * constraints.weights[key], 0) / 100
}

function compareRankedCandidates(left: RankedCandidate, right: RankedCandidate): number {
  if (left.exactFairnessAdjustedScore !== right.exactFairnessAdjustedScore) {
    return right.exactFairnessAdjustedScore - left.exactFairnessAdjustedScore
  }
  if (left.exactMinimumMemberUtility !== right.exactMinimumMemberUtility) {
    return right.exactMinimumMemberUtility - left.exactMinimumMemberUtility
  }
  if (left.plan.groupCostCents !== right.plan.groupCostCents) {
    return left.plan.groupCostCents - right.plan.groupCostCents
  }
  return left.plan.candidateId.localeCompare(right.plan.candidateId)
}

function addCandidate(
  accommodation: ComponentOption,
  transport: ComponentOption,
  activities: readonly ComponentOption[],
  constraints: readonly PrivateUserConstraints[],
): RankedCandidate | null {
  const selected = [accommodation, transport, ...activities]
  const groupCostCents = selected.reduce((total, option) => total + option.groupCostCents, 0)
  const estimatedShareCents = Math.ceil(groupCostCents / constraints.length)
  if (constraints.some((constraint) => estimatedShareCents > constraint.maxBudgetCents)) return null

  const attributes = packageAttributes(selected)
  const memberUtilities = constraints.map((constraint) => weightedUtility(attributes, constraint))
  const highestUtility = Math.max(...memberUtilities)
  const lowestUtility = Math.min(...memberUtilities)
  const meanUtility = memberUtilities.reduce((total, utility) => total + utility, 0) / memberUtilities.length
  const fairnessAdjustedScore = meanUtility - 0.35 * (highestUtility - lowestUtility)
  const candidateId = [
    'candidate',
    accommodation.id,
    transport.id,
    ...activities.map((activity) => activity.id),
  ].join(':')
  const componentSummary = selected.map((option) => option.title).join(' / ')

  return {
    memberUtilities,
    exactFairnessAdjustedScore: fairnessAdjustedScore,
    exactMinimumMemberUtility: lowestUtility,
    plan: {
      candidateId,
      label: accommodation.title + ' with ' + transport.title,
      componentSummary,
      groupCostCents,
      estimatedShareCents,
      groupFitScore: roundScore(fairnessAdjustedScore * 10),
      fairnessAdjustedScore: roundScore(fairnessAdjustedScore),
      minimumMemberUtility: roundScore(lowestUtility),
    },
  }
}

export function optimizeTrip(input: OptimizeTripInput): SafeRecommendationResult {
  const maxEnumeratedCandidates = input.maxEnumeratedCandidates ?? DEFAULT_MAX_ENUMERATED_CANDIDATES
  const maxReturnedAlternatives = input.maxReturnedAlternatives ?? DEFAULT_MAX_RETURNED_ALTERNATIVES
  if (!Number.isSafeInteger(maxReturnedAlternatives) || maxReturnedAlternatives < 0) {
    fail('invalid_input', 'maxReturnedAlternatives must be a non-negative integer')
  }

  assertCatalog(input.catalog)
  assertConstraints(input.tripId, input.privateConstraints)
  assertEnumerationCap(input.catalog, maxEnumeratedCandidates)

  const ranked: RankedCandidate[] = []
  let candidateCount = 0

  for (const accommodation of input.catalog.accommodations) {
    for (const transport of input.catalog.transports) {
      for (let index = 0; index < input.catalog.activities.length; index += 1) {
        const activity = input.catalog.activities[index]
        candidateCount += 1
        const candidate = addCandidate(accommodation, transport, [activity], input.privateConstraints)
        if (candidate) ranked.push(candidate)

        for (let secondIndex = index + 1; secondIndex < input.catalog.activities.length; secondIndex += 1) {
          const secondActivity = input.catalog.activities[secondIndex]
          candidateCount += 1
          const pairCandidate = addCandidate(accommodation, transport, [activity, secondActivity], input.privateConstraints)
          if (pairCandidate) ranked.push(pairCandidate)
        }
      }
    }
  }

  ranked.sort(compareRankedCandidates)
  const plans = ranked.slice(0, maxReturnedAlternatives + 1).map(({ plan }) => plan)
  return {
    tripId: input.tripId,
    plans,
    candidateCount,
    eligibleCandidateCount: ranked.length,
  }
}

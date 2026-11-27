import type { ActionHandler } from 'deepspace/worker'
import { optimizeTrip, OptimizerInputError } from '../domain/optimizer.js'
import { validateComponentOption, validatePrivateUserConstraints, type AccommodationOption, type ActivityOption, type ComponentOption, type PrivateUserConstraints, type TransportOption } from '../domain/trips.js'
import { requireActiveTripMember } from '../server/trip-access.js'
import { markTripRecommendationsStale } from './stale-recommendations.js'
import type { Env } from '../../worker.js'

interface MemberRow extends Record<string, unknown> {
  readonly userId?: unknown
  readonly status?: unknown
}

interface OptionRow extends Record<string, unknown> {
  readonly tripId?: unknown
  readonly kind?: unknown
  readonly optionKey?: unknown
  readonly title?: unknown
  readonly description?: unknown
  readonly groupCostCents?: unknown
  readonly inclusivePriceDescription?: unknown
  readonly comfort?: unknown
  readonly convenience?: unknown
  readonly experience?: unknown
}

interface ConstraintRow extends Record<string, unknown> {
  readonly tripId?: unknown
  readonly userId?: unknown
  readonly maxBudgetCents?: unknown
  readonly comfortWeight?: unknown
  readonly convenienceWeight?: unknown
  readonly experienceWeight?: unknown
  readonly updatedAt?: unknown
}

interface RecommendationInput { readonly tripId?: unknown }

function failure(error: string) {
  return { success: false as const, error }
}

function optionValue(record: { recordId: string; data: OptionRow }, tripId: string) {
  const data = record.data
  return {
    id: record.recordId,
    tripId,
    kind: data.kind,
    title: data.title,
    description: data.description,
    groupCostCents: data.groupCostCents,
    inclusivePriceDescription: data.inclusivePriceDescription,
    attributes: {
      comfort: data.comfort,
      convenience: data.convenience,
      experience: data.experience,
    },
  }
}

export const generateRecommendationAction: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const input = params as RecommendationInput
  if (typeof input.tripId !== 'string' || input.tripId.trim().length === 0) return failure('tripId is required')

  const access = await requireActiveTripMember(tools, userId, input.tripId)
  if (!access.ok) return failure(access.error)

  const members = await tools.query<MemberRow>('trip_members', {
    where: { tripId: input.tripId, status: 'active' },
    limit: 6,
  })
  if (!members.success) return failure('Active trip members could not be loaded')
  const memberIds = members.data.records
    .map((record) => record.data.userId)
    .filter((memberId): memberId is string => typeof memberId === 'string' && memberId.length > 0)
  if (memberIds.length < 3 || memberIds.length > 6) return failure('This room needs three through six active members')

  const options = await tools.query<OptionRow>('trip_options', {
    where: { tripId: input.tripId, status: 'active' },
    limit: 100,
  })
  if (!options.success) return failure('Trip options could not be loaded')
  const validatedOptions = options.data.records.map((record) => validateComponentOption(optionValue(record, input.tripId as string)))
  const optionIssues = validatedOptions.flatMap((result) => result.ok ? [] : result.issues.map((issue) => issue.path + ': ' + issue.message))
  if (optionIssues.length > 0) return failure('Trip options are invalid: ' + optionIssues.join('; '))
  const componentOptions: ComponentOption[] = validatedOptions.flatMap((result) => result.ok ? [result.value] : [])

  const constraints = await tools.query<ConstraintRow>('private_constraints', {
    where: { tripId: input.tripId },
    limit: 6,
  })
  if (!constraints.success) return failure('Private constraints could not be loaded')
  const byUserId = new Map(constraints.data.records.map((record) => [record.data.userId, record.data]))
  const privateConstraints = memberIds.map((memberId) => {
    const row = byUserId.get(memberId)
    return row ? validatePrivateUserConstraints({
      tripId: input.tripId,
      userId: memberId,
      maxBudgetCents: row.maxBudgetCents,
      weights: {
        comfort: row.comfortWeight,
        convenience: row.convenienceWeight,
        experience: row.experienceWeight,
      },
      updatedAt: row.updatedAt,
    }) : null
  })
  if (privateConstraints.some((result) => result === null || !result.ok)) return failure('Every active member must save private preferences before recommendations can be generated')
  const validatedConstraints: PrivateUserConstraints[] = privateConstraints.flatMap((result) => result && result.ok ? [result.value] : [])

  const catalog = {
    accommodations: componentOptions.filter((option): option is AccommodationOption => option.kind === 'accommodation'),
    transports: componentOptions.filter((option): option is TransportOption => option.kind === 'transport'),
    activities: componentOptions.filter((option): option is ActivityOption => option.kind === 'activity'),
  }
  try {
    const result = optimizeTrip({
      tripId: input.tripId as never,
      catalog,
      privateConstraints: validatedConstraints,
      maxReturnedAlternatives: 2,
    })
    const generatedAt = new Date().toISOString()
    const planVersion = crypto.randomUUID()
    const collaborators = [...memberIds]
    if (!await markTripRecommendationsStale(tools, input.tripId)) return failure('Previous recommendations could not be marked stale')
    const persisted = await tools.create('recommendations', {
      tripId: input.tripId,
      planVersion,
      collaborators,
      status: result.plans.length > 0 ? 'current' : 'no_solution',
      ...(result.plans[0] ? {
        topCandidateId: result.plans[0].candidateId,
        alternativeCandidateIds: result.plans.slice(1).map((plan) => plan.candidateId),
        groupCostCents: result.plans[0].groupCostCents,
        estimatedShareCents: result.plans[0].estimatedShareCents,
        groupFitScore: result.plans[0].groupFitScore,
        minimumMemberUtility: result.plans[0].minimumMemberUtility,
      } : {}),
      generatedAt,
    })
    if (!persisted.success) return failure('Recommendation could not be saved')
    return {
      success: true as const,
      data: {
        tripId: input.tripId,
        planVersion,
        status: result.plans.length > 0 ? 'current' as const : 'no_solution' as const,
        plans: result.plans,
        candidateCount: result.candidateCount,
        eligibleCandidateCount: result.eligibleCandidateCount,
        generatedAt,
      },
    }
  } catch (error) {
    if (error instanceof OptimizerInputError && (error.code === 'missing_component_category' || error.code === 'enumeration_cap_exceeded')) {
      return failure(error.message)
    }
    return failure(error instanceof Error ? error.message : 'Recommendation could not be generated')
  }
}

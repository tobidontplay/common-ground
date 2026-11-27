import type { ActionHandler } from 'deepspace/worker'
import { validatePrivateUserConstraints } from '../domain/trips.js'
import { requireActiveTripMember } from '../server/trip-access.js'
import type { Env } from '../../worker.js'
import { markTripRecommendationsStale } from './stale-recommendations.js'

interface PrivateConstraintsInput {
  readonly tripId?: unknown
  readonly maxBudgetCents?: unknown
  readonly weights?: unknown
}

interface PrivateConstraintsRow extends Record<string, unknown> {
  readonly tripId?: unknown
  readonly userId?: unknown
  readonly maxBudgetCents?: unknown
  readonly comfortWeight?: unknown
  readonly convenienceWeight?: unknown
  readonly experienceWeight?: unknown
}

interface PrivateConstraintsWriteResult {
  readonly tripId: string
  readonly updatedAt: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function invalidInput(message: string) {
  return { success: false as const, error: message }
}

export const savePrivateConstraintsAction: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const input = params as PrivateConstraintsInput
  if (typeof input.tripId !== 'string' || input.tripId.trim().length === 0) {
    return invalidInput('tripId is required')
  }
  if (!isRecord(input.weights)) return invalidInput('weights are required')

  const access = await requireActiveTripMember(tools, userId, input.tripId)
  if (!access.ok) return { success: false, error: access.error }

  const updatedAt = new Date().toISOString()
  const candidate = {
    tripId: input.tripId,
    userId,
    maxBudgetCents: input.maxBudgetCents,
    weights: {
      comfort: input.weights.comfort,
      convenience: input.weights.convenience,
      experience: input.weights.experience,
    },
    updatedAt,
  }
  const validated = validatePrivateUserConstraints(candidate)
  if (!validated.ok) {
    return invalidInput(validated.issues.map((issue) => issue.path + ': ' + issue.message).join('; '))
  }

  const existing = await tools.query<PrivateConstraintsRow>('private_constraints', {
    where: { tripId: input.tripId, userId },
    limit: 2,
  })
  if (!existing.success) return { success: false, error: 'Private constraints lookup failed' }
  if (existing.data.records.length > 1) {
    return { success: false, error: 'Multiple private constraint rows were found' }
  }

  const data = {
    maxBudgetCents: validated.value.maxBudgetCents,
    comfortWeight: validated.value.weights.comfort,
    convenienceWeight: validated.value.weights.convenience,
    experienceWeight: validated.value.weights.experience,
    updatedAt,
  }
  const current = existing.data.records[0]
  const write = current
    ? await tools.update('private_constraints', current.recordId, data)
    : await tools.create('private_constraints', { tripId: input.tripId, userId, ...data })
  if (!write.success) return { success: false, error: 'Private constraints could not be saved' }
  if (!await markTripRecommendationsStale(tools, input.tripId)) return { success: false, error: 'Preferences were saved, but the previous recommendation could not be marked stale' }

  const response: PrivateConstraintsWriteResult = { tripId: input.tripId, updatedAt }
  return { success: true, data: response }
}

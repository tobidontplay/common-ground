import type { ActionHandler } from 'deepspace/worker'
import { requireActiveTripMember } from '../server/trip-access.js'
import type { Env } from '../../worker.js'
import { markTripRecommendationsStale } from './stale-recommendations.js'

type OptionKind = 'accommodation' | 'transport' | 'activity'

interface CreateOptionInput {
  readonly tripId?: unknown
  readonly optionKey?: unknown
  readonly kind?: unknown
  readonly title?: unknown
  readonly description?: unknown
  readonly groupCostCents?: unknown
  readonly inclusivePriceDescription?: unknown
  readonly comfort?: unknown
  readonly convenience?: unknown
  readonly experience?: unknown
}

interface TripMemberRow extends Record<string, unknown> {
  readonly userId?: unknown
  readonly status?: unknown
}

function invalidInput(error: string) {
  return { success: false as const, error }
}

function text(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string' || value.trim().length === 0 || value.trim().length > maxLength) return null
  return value.trim()
}

function score(value: unknown): boolean {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 && value <= 10
}

export const createOptionAction: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const input = params as CreateOptionInput
  if (typeof input.tripId !== 'string' || input.tripId.trim().length === 0) return invalidInput('tripId is required')
  const optionKey = text(input.optionKey, 80)
  const title = text(input.title, 160)
  const description = text(input.description, 1000)
  const inclusivePriceDescription = text(input.inclusivePriceDescription, 500)
  if (!optionKey) return invalidInput('optionKey is required and must be 80 characters or fewer')
  if (!title) return invalidInput('title is required and must be 160 characters or fewer')
  if (!description) return invalidInput('description is required and must be 1000 characters or fewer')
  if (!inclusivePriceDescription) return invalidInput('inclusivePriceDescription is required')
  if (input.kind !== 'accommodation' && input.kind !== 'transport' && input.kind !== 'activity') return invalidInput('kind must be accommodation, transport, or activity')
  if (typeof input.groupCostCents !== 'number' || !Number.isSafeInteger(input.groupCostCents) || input.groupCostCents < 0) return invalidInput('groupCostCents must be a non-negative integer')
  if (!score(input.comfort) || !score(input.convenience) || !score(input.experience)) return invalidInput('comfort, convenience, and experience must be whole numbers from 1 to 10')

  const access = await requireActiveTripMember(tools, userId, input.tripId)
  if (!access.ok) return { success: false, error: access.error }
  if (access.membership.role !== 'organizer') return invalidInput('Organizer access is required to add trip options')

  const members = await tools.query<TripMemberRow>('trip_members', {
    where: { tripId: input.tripId, status: 'active' },
    limit: 6,
  })
  if (!members.success) return { success: false, error: 'Active trip members could not be loaded' }
  const collaborators = members.data.records
    .map((record) => record.data.userId)
    .filter((memberId): memberId is string => typeof memberId === 'string' && memberId.length > 0)
  if (!collaborators.includes(userId)) collaborators.push(userId)

  const created = await tools.create('trip_options', {
    tripId: input.tripId,
    optionKey,
    ownerId: userId,
    collaborators,
    kind: input.kind as OptionKind,
    title,
    description,
    groupCostCents: input.groupCostCents,
    inclusivePriceDescription,
    comfort: input.comfort,
    convenience: input.convenience,
    experience: input.experience,
    status: 'active',
  })
  if (!created.success) return { success: false, error: 'Trip option could not be saved' }
  if (!await markTripRecommendationsStale(tools, input.tripId)) return { success: false, error: 'Option was saved, but the previous recommendation could not be marked stale' }
  return { success: true, data: { optionId: created.data.recordId, tripId: input.tripId, optionKey } }
}

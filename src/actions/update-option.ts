import type { ActionHandler } from 'deepspace/worker'
import { requireActiveTripMember } from '../server/trip-access.js'
import type { Env } from '../../worker.js'
import { markTripRecommendationsStale } from './stale-recommendations.js'

interface OptionRow extends Record<string, unknown> {
  readonly tripId?: unknown
  readonly status?: unknown
}

interface UpdateOptionInput {
  readonly tripId?: unknown
  readonly optionId?: unknown
  readonly title?: unknown
  readonly description?: unknown
  readonly groupCostCents?: unknown
  readonly inclusivePriceDescription?: unknown
  readonly comfort?: unknown
  readonly convenience?: unknown
  readonly experience?: unknown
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

async function requireOrganizer(tools: Parameters<typeof requireActiveTripMember>[0], userId: string, tripId: unknown) {
  const access = await requireActiveTripMember(tools, userId, tripId)
  if (!access.ok) return { success: false as const, error: access.error }
  if (access.membership.role !== 'organizer') return { success: false as const, error: 'Organizer access is required to manage trip options' }
  return { success: true as const }
}

export const updateOptionAction: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const input = params as UpdateOptionInput
  if (typeof input.tripId !== 'string' || typeof input.optionId !== 'string' || input.tripId.trim().length === 0 || input.optionId.trim().length === 0) return invalidInput('tripId and optionId are required')
  const access = await requireOrganizer(tools, userId, input.tripId)
  if (!access.success) return access
  const option = await tools.get<OptionRow>('trip_options', input.optionId)
  if (!option.success || option.data.record.data.tripId !== input.tripId) return invalidInput('Trip option was not found in this room')
  if (option.data.record.data.status === 'archived') return invalidInput('Archived options cannot be edited')
  const title = text(input.title, 160)
  const description = text(input.description, 1000)
  const inclusivePriceDescription = text(input.inclusivePriceDescription, 500)
  if (!title || !description || !inclusivePriceDescription) return invalidInput('Option text is required and must fit the field limits')
  if (typeof input.groupCostCents !== 'number' || !Number.isSafeInteger(input.groupCostCents) || input.groupCostCents < 0) return invalidInput('groupCostCents must be a non-negative integer')
  if (!score(input.comfort) || !score(input.convenience) || !score(input.experience)) return invalidInput('comfort, convenience, and experience must be whole numbers from 1 to 10')
  const update = await tools.update('trip_options', input.optionId, { title, description, groupCostCents: input.groupCostCents, inclusivePriceDescription, comfort: input.comfort, convenience: input.convenience, experience: input.experience })
  if (!update.success) return { success: false, error: 'Trip option could not be updated' }
  if (!await markTripRecommendationsStale(tools, input.tripId)) return { success: false, error: 'Option was updated, but the previous recommendation could not be marked stale' }
  return { success: true, data: { optionId: input.optionId, tripId: input.tripId } }
}

export const archiveOptionAction: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const input = params as Pick<UpdateOptionInput, 'tripId' | 'optionId'>
  if (typeof input.tripId !== 'string' || typeof input.optionId !== 'string') return invalidInput('tripId and optionId are required')
  const access = await requireOrganizer(tools, userId, input.tripId)
  if (!access.success) return access
  const option = await tools.get<OptionRow>('trip_options', input.optionId)
  if (!option.success || option.data.record.data.tripId !== input.tripId) return invalidInput('Trip option was not found in this room')
  const update = await tools.update('trip_options', input.optionId, { status: 'archived' })
  if (!update.success) return { success: false, error: 'Trip option could not be archived' }
  if (!await markTripRecommendationsStale(tools, input.tripId)) return { success: false, error: 'Option was archived, but the previous recommendation could not be marked stale' }
  return { success: true, data: { optionId: input.optionId, tripId: input.tripId, status: 'archived' } }
}

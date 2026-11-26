import type { ActionHandler } from 'deepspace/worker'
import type { Env } from '../../worker.js'

interface CreateTripInput {
  readonly name?: unknown
  readonly destination?: unknown
  readonly startDate?: unknown
  readonly endDate?: unknown
}

interface CreatedTrip {
  readonly tripId: string
  readonly membershipId: string
}

function invalidInput(message: string) {
  return { success: false as const, error: message }
}

function requiredText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string' || value.trim().length === 0) return null
  const normalized = value.trim()
  return normalized.length <= maxLength ? normalized : null
}

function optionalDate(value: unknown): string | undefined | null {
  if (value === undefined || value === '') return undefined
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) return null
  return value
}

export const createTripAction: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const input = params as CreateTripInput
  const name = requiredText(input.name, 160)
  const destination = requiredText(input.destination, 160)
  if (!name) return invalidInput('name is required and must be 160 characters or fewer')
  if (!destination) return invalidInput('destination is required and must be 160 characters or fewer')

  const startDate = optionalDate(input.startDate)
  const endDate = optionalDate(input.endDate)
  if (startDate === null) return invalidInput('startDate must be a valid date')
  if (endDate === null) return invalidInput('endDate must be a valid date')
  if (startDate && endDate && Date.parse(endDate) <= Date.parse(startDate)) {
    return invalidInput('endDate must be after startDate')
  }

  const collaborators = [userId]
  const trip = await tools.create('trips', {
    ownerId: userId,
    collaborators,
    name,
    destination,
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
    status: 'draft',
  })
  if (!trip.success) return { success: false, error: 'Trip could not be created' }

  const membership = await tools.create('trip_members', {
    tripId: trip.data.recordId,
    userId,
    collaborators,
    role: 'organizer',
    status: 'active',
    joinedAt: new Date().toISOString(),
  })
  if (!membership.success) {
    await tools.remove('trips', trip.data.recordId)
    return { success: false, error: 'Trip could not finish setting up its organizer membership' }
  }

  const data: CreatedTrip = { tripId: trip.data.recordId, membershipId: membership.data.recordId }
  return { success: true, data }
}

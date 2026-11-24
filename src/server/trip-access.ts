import type { ActionTools } from 'deepspace/worker'

export interface TripMemberRecord {
  readonly tripId: string
  readonly userId: string
  readonly role: 'organizer' | 'member'
  readonly status: 'active'
}

interface RawTripMember extends Record<string, unknown> {
  readonly tripId?: unknown
  readonly userId?: unknown
  readonly role?: unknown
  readonly status?: unknown
}

export type TripAccessResult =
  | { readonly ok: true; readonly membership: TripMemberRecord }
  | { readonly ok: false; readonly error: string }

function isTripId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function parseMembership(value: RawTripMember): TripMemberRecord | null {
  if (!isTripId(value.tripId) || !isTripId(value.userId)) return null
  if (value.status !== 'active') return null
  if (value.role !== 'organizer' && value.role !== 'member') return null
  return {
    tripId: value.tripId,
    userId: value.userId,
    role: value.role,
    status: 'active',
  }
}

export async function requireActiveTripMember(
  tools: ActionTools,
  userId: string,
  tripId: unknown,
): Promise<TripAccessResult> {
  if (!isTripId(tripId)) return { ok: false, error: 'A valid tripId is required' }
  if (!isTripId(userId)) return { ok: false, error: 'Authenticated user is required' }

  const result = await tools.query<RawTripMember>('trip_members', {
    where: { tripId, userId, status: 'active' },
    limit: 1,
  })
  if (!result.success) return { ok: false, error: 'Trip membership lookup failed' }

  const record = result.data.records[0]
  const membership = record ? parseMembership(record.data) : null
  return membership
    ? { ok: true, membership }
    : { ok: false, error: 'Active trip membership is required' }
}

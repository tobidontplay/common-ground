import type { ActionTools } from 'deepspace/worker'

interface RecommendationRow extends Record<string, unknown> {
  readonly tripId?: unknown
  readonly status?: unknown
}

export async function markTripRecommendationsStale(tools: ActionTools, tripId: string): Promise<boolean> {
  const current = await tools.query<RecommendationRow>('recommendations', {
    where: { tripId, status: 'current' },
    limit: 20,
  })
  if (!current.success) return false
  const results = await Promise.all(current.data.records
    .filter((record) => record.data.tripId === tripId && record.data.status === 'current')
    .map((record) => tools.update('recommendations', record.recordId, { status: 'stale' })))
  return results.every((result) => result.success)
}

import { optimizeTrip } from './domain/optimizer'
import type { ComponentCatalog, PrivateUserConstraints, TripId } from './domain/trips'

export const demoMembers = [
  { name: 'Maya', initials: 'M', tone: 'bg-primary text-primary-foreground' },
  { name: 'Andre', initials: 'A', tone: 'bg-info text-info-foreground' },
  { name: 'Priya', initials: 'P', tone: 'bg-success text-success-foreground' },
  { name: 'Jonah', initials: 'J', tone: 'bg-[#d9b8a9] text-[#241711]' },
] as const

const demoTripId = 'demo-miami' as TripId
const demoCatalog = {
  accommodations: [
    { id: 'stay-little-havana', tripId: demoTripId, kind: 'accommodation', title: 'Little Havana stay', description: 'Fictional curated stay', groupCostCents: 120000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 8, convenience: 7, experience: 9 } },
    { id: 'stay-design-district', tripId: demoTripId, kind: 'accommodation', title: 'Design District loft', description: 'Fictional curated stay', groupCostCents: 132000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 9, convenience: 8, experience: 8 } },
  ],
  transports: [
    { id: 'ride-shared', tripId: demoTripId, kind: 'transport', title: 'Shared airport transfer', description: 'Fictional curated transport', groupCostCents: 36000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 7, convenience: 9, experience: 6 } },
  ],
  activities: [
    { id: 'activity-sail', tripId: demoTripId, kind: 'activity', title: 'Sunset sail', description: 'Fictional curated activity', groupCostCents: 48000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 6, convenience: 8, experience: 10 } },
    { id: 'activity-table', tripId: demoTripId, kind: 'activity', title: 'Local table', description: 'Fictional curated activity', groupCostCents: 18000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 8, convenience: 7, experience: 9 } },
    { id: 'activity-key-biscayne', tripId: demoTripId, kind: 'activity', title: 'Key Biscayne morning', description: 'Fictional curated activity', groupCostCents: 32000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 7, convenience: 6, experience: 9 } },
  ],
} as unknown as ComponentCatalog

function demoPrivateConstraints(mayaBudgetCents: number): readonly PrivateUserConstraints[] {
  return [
    { tripId: demoTripId, userId: 'demo-maya', maxBudgetCents: mayaBudgetCents, weights: { comfort: 40, convenience: 30, experience: 30 }, updatedAt: '2026-01-01T00:00:00Z' },
    { tripId: demoTripId, userId: 'demo-andre', maxBudgetCents: 80000, weights: { comfort: 25, convenience: 45, experience: 30 }, updatedAt: '2026-01-01T00:00:00Z' },
    { tripId: demoTripId, userId: 'demo-priya', maxBudgetCents: 76000, weights: { comfort: 30, convenience: 20, experience: 50 }, updatedAt: '2026-01-01T00:00:00Z' },
    { tripId: demoTripId, userId: 'demo-jonah', maxBudgetCents: 72000, weights: { comfort: 35, convenience: 35, experience: 30 }, updatedAt: '2026-01-01T00:00:00Z' },
  ] as unknown as readonly PrivateUserConstraints[]
}

export interface DemoPlan {
  readonly candidateId: string
  readonly label: string
  readonly detail: string
  readonly share: string
  readonly score: string
}

export function getDemoPlans(mayaBudgetCents: number): readonly DemoPlan[] {
  return optimizeTrip({ tripId: demoTripId, catalog: demoCatalog, privateConstraints: demoPrivateConstraints(mayaBudgetCents), maxReturnedAlternatives: 2 }).plans.map((plan) => ({
    candidateId: plan.candidateId,
    label: plan.label,
    detail: plan.componentSummary,
    share: '$' + (plan.estimatedShareCents / 100).toFixed(0),
    score: String(Math.round(plan.groupFitScore)),
  }))
}

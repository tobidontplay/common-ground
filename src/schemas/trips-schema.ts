import type { CollectionSchema } from 'deepspace/schema'

const noAnonymousAccess = {
  '*': { read: false, create: false, update: false, delete: false },
  viewer: { read: false, create: false, update: false, delete: false },
} as const

const adminAccess = { read: true, create: true, update: true, delete: true } as const

export const tripsSchema: CollectionSchema = {
  name: 'trips',
  columns: [
    { name: 'ownerId', storage: 'text', interpretation: 'plain', required: true, userBound: true, immutable: true },
    { name: 'collaborators', storage: 'text', interpretation: { kind: 'json' }, required: true, default: [] },
    { name: 'name', storage: 'text', interpretation: 'plain', required: true, maxLength: 160 },
    { name: 'destination', storage: 'text', interpretation: 'plain', required: true, maxLength: 160 },
    { name: 'startDate', storage: 'text', interpretation: { kind: 'date' } },
    { name: 'endDate', storage: 'text', interpretation: { kind: 'date' } },
    { name: 'status', storage: 'text', interpretation: { kind: 'select', options: ['draft', 'active', 'decision', 'agreed', 'archived'] }, default: 'draft' },
  ],
  ownerField: 'ownerId',
  collaboratorsField: 'collaborators',
  permissions: {
    ...noAnonymousAccess,
    member: {
      read: 'shared',
      create: true,
      update: 'own',
      delete: 'own',
      writableFields: ['name', 'destination', 'startDate', 'endDate', 'status'],
    },
    admin: adminAccess,
  },
}

export const tripMembersSchema: CollectionSchema = {
  name: 'trip_members',
  columns: [
    { name: 'tripId', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'collaborators', storage: 'text', interpretation: { kind: 'json' }, required: true, default: [] },
    { name: 'role', storage: 'text', interpretation: { kind: 'select', options: ['organizer', 'member'] }, required: true },
    { name: 'status', storage: 'text', interpretation: { kind: 'select', options: ['invited', 'active', 'revoked'] }, required: true },
    { name: 'joinedAt', storage: 'text', interpretation: { kind: 'datetime' } },
  ],
  collaboratorsField: 'collaborators',
  uniqueOn: ['tripId', 'userId'],
  permissions: {
    ...noAnonymousAccess,
    member: { read: 'shared', create: false, update: false, delete: false },
    admin: adminAccess,
  },
}

export const tripOptionsSchema: CollectionSchema = {
  name: 'trip_options',
  columns: [
    { name: 'tripId', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'optionKey', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'ownerId', storage: 'text', interpretation: 'plain', required: true, userBound: true, immutable: true },
    { name: 'collaborators', storage: 'text', interpretation: { kind: 'json' }, required: true, default: [] },
    { name: 'kind', storage: 'text', interpretation: { kind: 'select', options: ['accommodation', 'transport', 'activity'] }, required: true },
    { name: 'title', storage: 'text', interpretation: 'plain', required: true, maxLength: 160 },
    { name: 'description', storage: 'text', interpretation: 'plain', required: true, maxLength: 1000 },
    { name: 'groupCostCents', storage: 'number', interpretation: 'plain', required: true },
    { name: 'inclusivePriceDescription', storage: 'text', interpretation: 'plain', required: true, maxLength: 500 },
    { name: 'comfort', storage: 'number', interpretation: 'plain', required: true },
    { name: 'convenience', storage: 'number', interpretation: 'plain', required: true },
    { name: 'experience', storage: 'number', interpretation: 'plain', required: true },
    { name: 'status', storage: 'text', interpretation: { kind: 'select', options: ['draft', 'active', 'archived'] }, default: 'draft' },
  ],
  ownerField: 'ownerId',
  collaboratorsField: 'collaborators',
  uniqueOn: ['tripId', 'optionKey'],
  permissions: {
    ...noAnonymousAccess,
    member: { read: 'shared', create: false, update: false, delete: false },
    admin: adminAccess,
  },
}

export const privateConstraintsSchema: CollectionSchema = {
  name: 'private_constraints',
  columns: [
    { name: 'tripId', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true, userBound: true, immutable: true },
    { name: 'maxBudgetCents', storage: 'number', interpretation: 'plain', required: true },
    { name: 'comfortWeight', storage: 'number', interpretation: 'plain', required: true },
    { name: 'convenienceWeight', storage: 'number', interpretation: 'plain', required: true },
    { name: 'experienceWeight', storage: 'number', interpretation: 'plain', required: true },
    { name: 'updatedAt', storage: 'text', interpretation: { kind: 'datetime' }, required: true },
  ],
  ownerField: 'userId',
  uniqueOn: ['tripId', 'userId'],
  permissions: {
    ...noAnonymousAccess,
    member: { read: 'own', create: false, update: false, delete: false },
    admin: adminAccess,
  },
}

export const recommendationsSchema: CollectionSchema = {
  name: 'recommendations',
  columns: [
    { name: 'tripId', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'planVersion', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'collaborators', storage: 'text', interpretation: { kind: 'json' }, required: true, default: [] },
    { name: 'status', storage: 'text', interpretation: { kind: 'select', options: ['current', 'stale', 'no_solution'] }, required: true },
    { name: 'topCandidateId', storage: 'text', interpretation: 'plain' },
    { name: 'alternativeCandidateIds', storage: 'text', interpretation: { kind: 'json' }, default: [] },
    { name: 'groupCostCents', storage: 'number', interpretation: 'plain' },
    { name: 'estimatedShareCents', storage: 'number', interpretation: 'plain' },
    { name: 'groupFitScore', storage: 'number', interpretation: 'plain' },
    { name: 'minimumMemberUtility', storage: 'number', interpretation: 'plain' },
    { name: 'generatedAt', storage: 'text', interpretation: { kind: 'datetime' }, required: true },
  ],
  collaboratorsField: 'collaborators',
  uniqueOn: ['tripId', 'planVersion'],
  permissions: {
    ...noAnonymousAccess,
    member: { read: 'shared', create: false, update: false, delete: false },
    admin: adminAccess,
  },
}

export const invitationsSchema: CollectionSchema = {
  name: 'invitations',
  columns: [
    { name: 'tripId', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'ownerId', storage: 'text', interpretation: 'plain', required: true, userBound: true, immutable: true },
    { name: 'email', storage: 'text', interpretation: { kind: 'email' }, required: true, immutable: true },
    { name: 'inviteTokenHash', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'status', storage: 'text', interpretation: { kind: 'select', options: ['pending', 'accepted', 'revoked', 'expired'] }, required: true },
    { name: 'expiresAt', storage: 'text', interpretation: { kind: 'datetime' }, required: true },
  ],
  ownerField: 'ownerId',
  uniqueOn: ['tripId', 'email', 'status'],
  permissions: {
    ...noAnonymousAccess,
    member: { read: false, create: false, update: false, delete: false },
    admin: adminAccess,
  },
}

export const approvalRoundsSchema: CollectionSchema = {
  name: 'approval_rounds',
  columns: [
    { name: 'tripId', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'planVersion', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'collaborators', storage: 'text', interpretation: { kind: 'json' }, required: true, default: [] },
    { name: 'disclosure', storage: 'text', interpretation: { kind: 'select', options: ['named', 'private'] }, required: true },
    { name: 'status', storage: 'text', interpretation: { kind: 'select', options: ['open', 'agreed', 'changes_requested', 'expired'] }, required: true },
    { name: 'openedAt', storage: 'text', interpretation: { kind: 'datetime' }, required: true },
    { name: 'closedAt', storage: 'text', interpretation: { kind: 'datetime' } },
  ],
  collaboratorsField: 'collaborators',
  uniqueOn: ['tripId', 'planVersion'],
  permissions: {
    ...noAnonymousAccess,
    member: { read: 'shared', create: false, update: false, delete: false },
    admin: adminAccess,
  },
}

export const approvalBallotsSchema: CollectionSchema = {
  name: 'approval_ballots',
  columns: [
    { name: 'roundId', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'tripId', storage: 'text', interpretation: 'plain', required: true, immutable: true },
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true, userBound: true, immutable: true },
    { name: 'decision', storage: 'text', interpretation: { kind: 'select', options: ['approve', 'request_changes'] }, required: true },
    { name: 'submittedAt', storage: 'text', interpretation: { kind: 'datetime' }, required: true },
  ],
  ownerField: 'userId',
  uniqueOn: ['roundId', 'userId'],
  permissions: {
    ...noAnonymousAccess,
    member: { read: 'own', create: false, update: false, delete: false },
    admin: adminAccess,
  },
}

export const tripSchemas: CollectionSchema[] = [
  tripsSchema,
  tripMembersSchema,
  tripOptionsSchema,
  privateConstraintsSchema,
  recommendationsSchema,
  invitationsSchema,
  approvalRoundsSchema,
  approvalBallotsSchema,
]

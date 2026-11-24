/*
 * Pure Common Ground domain models and validation.
 * This file does not import DeepSpace or React.
 */

export type Brand<T, Name extends string> = T & { readonly __brand: Name }
export type TripId = Brand<string, 'TripId'>
export type MembershipId = Brand<string, 'MembershipId'>
export type ComponentOptionId = Brand<string, 'ComponentOptionId'>
export type PackageProposalId = Brand<string, 'PackageProposalId'>
export type CandidateId = Brand<string, 'CandidateId'>
export type RecommendationId = Brand<string, 'RecommendationId'>
export type ApprovalRoundId = Brand<string, 'ApprovalRoundId'>
export type BallotId = Brand<string, 'BallotId'>
export type UserId = Brand<string, 'UserId'>
export type PlanVersion = Brand<string, 'PlanVersion'>

export type TripRole = 'organizer' | 'member'
export type MembershipStatus = 'invited' | 'active' | 'revoked'
export type ComponentKind = 'accommodation' | 'transport' | 'activity'
export type ApprovalDisclosure = 'named' | 'private'
export type ApprovalRoundStatus = 'open' | 'agreed' | 'changes_requested' | 'expired'
export type BallotDecision = 'approve' | 'request_changes'

export interface Trip {
  readonly id: TripId
  readonly name: string
  readonly destination: string
  readonly startDate?: string
  readonly endDate?: string
  readonly activeMemberIds: readonly UserId[]
  readonly createdAt: string
}

export interface Membership {
  readonly id: MembershipId
  readonly tripId: TripId
  readonly userId: UserId
  readonly role: TripRole
  readonly status: MembershipStatus
  readonly joinedAt?: string
}

export interface ComponentAttributes {
  readonly comfort: number
  readonly convenience: number
  readonly experience: number
}

export interface ComponentOption {
  readonly id: ComponentOptionId
  readonly tripId: TripId
  readonly kind: ComponentKind
  readonly title: string
  readonly description: string
  readonly groupCostCents: number
  readonly inclusivePriceDescription: string
  readonly attributes: ComponentAttributes
}

export type AccommodationOption = ComponentOption & { readonly kind: 'accommodation' }
export type TransportOption = ComponentOption & { readonly kind: 'transport' }
export type ActivityOption = ComponentOption & { readonly kind: 'activity' }

export interface ComponentCatalog {
  readonly accommodations: readonly AccommodationOption[]
  readonly transports: readonly TransportOption[]
  readonly activities: readonly ActivityOption[]
}

export type ActivitySelection =
  | readonly [ComponentOptionId]
  | readonly [ComponentOptionId, ComponentOptionId]

export interface PackageProposal {
  readonly id: PackageProposalId
  readonly tripId: TripId
  readonly label: string
  readonly accommodationId: ComponentOptionId
  readonly transportId: ComponentOptionId
  readonly activityIds: ActivitySelection
  readonly groupCostCents: number
  readonly inclusivePriceDescription: string
  readonly createdAt: string
}

export interface PreferenceWeights {
  readonly comfort: number
  readonly convenience: number
  readonly experience: number
}

export interface PrivateUserConstraints {
  readonly tripId: TripId
  readonly userId: UserId
  readonly maxBudgetCents: number
  readonly weights: PreferenceWeights
  readonly updatedAt: string
}

export interface Candidate {
  readonly id: CandidateId
  readonly tripId: TripId
  readonly packageProposalId: PackageProposalId
  readonly activeMemberCount: number
  readonly estimatedShareCents: number
  readonly eligible: boolean
}

export interface Recommendation {
  readonly id: RecommendationId
  readonly tripId: TripId
  readonly planVersion: PlanVersion
  readonly topCandidateId: CandidateId
  readonly alternativeCandidateIds: readonly CandidateId[]
  readonly generatedAt: string
  readonly stale: boolean
}

export interface ApprovalRound {
  readonly id: ApprovalRoundId
  readonly tripId: TripId
  readonly planVersion: PlanVersion
  readonly disclosure: ApprovalDisclosure
  readonly status: ApprovalRoundStatus
  readonly openedAt: string
  readonly closedAt?: string
}

export interface Ballot {
  readonly id: BallotId
  readonly roundId: ApprovalRoundId
  readonly tripId: TripId
  readonly memberId: UserId
  readonly decision: BallotDecision
  readonly submittedAt: string
}

export interface DeepSpaceRecordEnvelope<T> {
  readonly recordId: string
  readonly collection: string
  readonly room: string
  readonly recordVersion: number
  readonly createdAt: string
  readonly updatedAt: string
  readonly data: T
}

export interface TripSummaryViewModel {
  readonly id: string
  readonly name: string
  readonly destination: string
  readonly activeMemberCount: number
  readonly status: 'setup' | 'ready' | 'decision' | 'agreed'
}

export interface CandidateCardViewModel {
  readonly id: string
  readonly label: string
  readonly estimatedShareCents: number
  readonly groupFitScore: number
  readonly eligible: boolean
  readonly stale: boolean
}

export interface DecisionSummaryViewModel {
  readonly roundId: string
  readonly planVersion: string
  readonly disclosure: ApprovalDisclosure
  readonly approvedCount: number
  readonly activeMemberCount: number
  readonly status: ApprovalRoundStatus
}

export interface ValidationIssue {
  readonly path: string
  readonly message: string
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] }

const MIN_ACTIVE_MEMBERS = 3
const MAX_ACTIVE_MEMBERS = 6
const MAX_SAFE_CENTS = Number.MAX_SAFE_INTEGER

const fail = <T>(...issues: ValidationIssue[]): ValidationResult<T> => ({ ok: false, issues })
const success = <T>(value: T): ValidationResult<T> => ({ ok: true, value })
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const nonEmpty = (value: unknown, path: string): ValidationIssue | undefined =>
  typeof value === 'string' && value.trim().length > 0 ? undefined : { path, message: 'must be a non-empty string' }
const integer = (value: unknown, path: string, minimum = 0, maximum = MAX_SAFE_CENTS): ValidationIssue | undefined =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum && value <= maximum
    ? undefined
    : { path, message: 'must be a safe integer in the allowed range' }
const dateValue = (value: unknown, path: string): ValidationIssue | undefined =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? undefined : { path, message: 'must be a valid date or datetime' }
const score = (value: unknown, path: string): ValidationIssue | undefined => integer(value, path, 1, 10)
const idValue = (value: unknown, path: string): ValidationIssue | undefined => nonEmpty(value, path)
const asId = <Name extends string>(value: string): Brand<string, Name> => value as Brand<string, Name>
const collect = (values: readonly (ValidationIssue | undefined)[]): ValidationIssue[] =>
  values.filter((value): value is ValidationIssue => value !== undefined)

function attributes(value: unknown, path: string): ValidationIssue[] {
  if (!isRecord(value)) return [{ path, message: 'must contain comfort, convenience, and experience' }]
  return collect((['comfort', 'convenience', 'experience'] as const).map((key) => score(value[key], path + '.' + key)))
}

function weights(value: unknown, path: string): ValidationIssue[] {
  if (!isRecord(value)) return [{ path, message: 'must contain comfort, convenience, and experience' }]
  const issues = collect((['comfort', 'convenience', 'experience'] as const).map((key) => integer(value[key], path + '.' + key, 0, 100)))
  if (issues.length > 0) return issues
  const total = Number(value.comfort) + Number(value.convenience) + Number(value.experience)
  return total === 100 ? [] : [{ path, message: 'weights must total 100' }]
}

export function validateTrip(value: unknown): ValidationResult<Trip> {
  if (!isRecord(value)) return fail({ path: '', message: 'trip must be an object' })
  const issues = collect([
    idValue(value.id, 'id'),
    nonEmpty(value.name, 'name'),
    nonEmpty(value.destination, 'destination'),
    nonEmpty(value.createdAt, 'createdAt'),
    value.startDate === undefined ? undefined : dateValue(value.startDate, 'startDate'),
    value.endDate === undefined ? undefined : dateValue(value.endDate, 'endDate'),
  ])
  const memberIds: readonly unknown[] | undefined = Array.isArray(value.activeMemberIds) ? value.activeMemberIds : undefined
  if (!memberIds) issues.push({ path: 'activeMemberIds', message: 'must be an array' })
  else {
    if (memberIds.length < MIN_ACTIVE_MEMBERS || memberIds.length > MAX_ACTIVE_MEMBERS) {
      issues.push({ path: 'activeMemberIds', message: 'must contain 3 through 6 active members' })
    }
    memberIds.forEach((id, index) => {
      const problem = idValue(id, 'activeMemberIds[' + index + ']')
      if (problem) issues.push(problem)
      if (memberIds.indexOf(id) !== index) issues.push({ path: 'activeMemberIds[' + index + ']', message: 'must be unique' })
    })
  }
  if (typeof value.startDate === 'string' && typeof value.endDate === 'string' && Date.parse(value.endDate) <= Date.parse(value.startDate)) {
    issues.push({ path: 'endDate', message: 'must be after startDate' })
  }
  const validMemberIds = memberIds ?? []
  return issues.length > 0
    ? fail(...issues)
    : success({
        id: asId<'TripId'>(value.id as string),
        name: value.name as string,
        destination: value.destination as string,
        ...(value.startDate === undefined ? {} : { startDate: value.startDate as string }),
        ...(value.endDate === undefined ? {} : { endDate: value.endDate as string }),
        activeMemberIds: validMemberIds.map((id) => asId<'UserId'>(id as string)),
        createdAt: value.createdAt as string,
      })
}

export function validateMembership(value: unknown): ValidationResult<Membership> {
  if (!isRecord(value)) return fail({ path: '', message: 'membership must be an object' })
  const issues = collect([
    idValue(value.id, 'id'),
    idValue(value.tripId, 'tripId'),
    idValue(value.userId, 'userId'),
    value.role === 'organizer' || value.role === 'member' ? undefined : { path: 'role', message: 'must be organizer or member' },
    value.status === 'invited' || value.status === 'active' || value.status === 'revoked' ? undefined : { path: 'status', message: 'has an invalid status' },
    value.joinedAt === undefined ? undefined : dateValue(value.joinedAt, 'joinedAt'),
  ])
  return issues.length > 0
    ? fail(...issues)
    : success({
        id: asId<'MembershipId'>(value.id as string),
        tripId: asId<'TripId'>(value.tripId as string),
        userId: asId<'UserId'>(value.userId as string),
        role: value.role as TripRole,
        status: value.status as MembershipStatus,
        ...(value.joinedAt === undefined ? {} : { joinedAt: value.joinedAt as string }),
      })
}

export function validateComponentOption(value: unknown): ValidationResult<ComponentOption> {
  if (!isRecord(value)) return fail({ path: '', message: 'component option must be an object' })
  const issues = collect([
    idValue(value.id, 'id'),
    idValue(value.tripId, 'tripId'),
    value.kind === 'accommodation' || value.kind === 'transport' || value.kind === 'activity' ? undefined : { path: 'kind', message: 'has an invalid kind' },
    nonEmpty(value.title, 'title'),
    nonEmpty(value.description, 'description'),
    integer(value.groupCostCents, 'groupCostCents'),
    nonEmpty(value.inclusivePriceDescription, 'inclusivePriceDescription'),
    ...attributes(value.attributes, 'attributes'),
  ])
  return issues.length > 0
    ? fail(...issues)
    : success({
        id: asId<'ComponentOptionId'>(value.id as string),
        tripId: asId<'TripId'>(value.tripId as string),
        kind: value.kind as ComponentKind,
        title: value.title as string,
        description: value.description as string,
        groupCostCents: value.groupCostCents as number,
        inclusivePriceDescription: value.inclusivePriceDescription as string,
        attributes: value.attributes as ComponentAttributes,
      })
}

/*
 * An atomic package has exactly one accommodation, one transport, and one or
 * two distinct activities. Its cost is the sum of those selected components.
 * A component appears once and cannot be counted again as a package surcharge.
 */
export function validatePackageProposal(value: unknown, catalog?: ComponentCatalog): ValidationResult<PackageProposal> {
  if (!isRecord(value)) return fail({ path: '', message: 'package proposal must be an object' })
  const issues = collect([
    idValue(value.id, 'id'),
    idValue(value.tripId, 'tripId'),
    nonEmpty(value.label, 'label'),
    idValue(value.accommodationId, 'accommodationId'),
    idValue(value.transportId, 'transportId'),
    integer(value.groupCostCents, 'groupCostCents'),
    nonEmpty(value.inclusivePriceDescription, 'inclusivePriceDescription'),
    nonEmpty(value.createdAt, 'createdAt'),
  ])
  const activityIds: readonly unknown[] | undefined = Array.isArray(value.activityIds) ? value.activityIds : undefined
  if (!activityIds || (activityIds.length !== 1 && activityIds.length !== 2)) {
    issues.push({ path: 'activityIds', message: 'must contain exactly one or two activities' })
  } else {
    activityIds.forEach((id, index) => {
      const problem = idValue(id, 'activityIds[' + index + ']')
      if (problem) issues.push(problem)
      if (activityIds.indexOf(id) !== index) issues.push({ path: 'activityIds[' + index + ']', message: 'activities must be distinct' })
    })
  }
  if (catalog) {
    const accommodation = catalog.accommodations.find((option) => option.id === value.accommodationId)
    const transport = catalog.transports.find((option) => option.id === value.transportId)
    const selectedActivities = Array.isArray(activityIds) ? activityIds.map((id) => catalog.activities.find((option) => option.id === id)) : []
    if (!accommodation) issues.push({ path: 'accommodationId', message: 'must reference one catalog accommodation' })
    if (!transport) issues.push({ path: 'transportId', message: 'must reference one catalog transport' })
    if (selectedActivities.some((option) => option === undefined)) issues.push({ path: 'activityIds', message: 'must reference catalog activities' })
    const selected = [accommodation, transport, ...selectedActivities].filter((option): option is ComponentOption => option !== undefined)
    if (selected.length === 2 + selectedActivities.length) {
      const expected = selected.reduce((total, option) => total + option.groupCostCents, 0)
      if (value.groupCostCents !== expected) issues.push({ path: 'groupCostCents', message: 'must equal the selected component costs' })
      if (selected.some((option) => option.tripId !== value.tripId)) issues.push({ path: 'tripId', message: 'all components must belong to the same trip' })
    }
  }
  const validActivityIds = activityIds ?? []
  return issues.length > 0
    ? fail(...issues)
    : success({
        id: asId<'PackageProposalId'>(value.id as string),
        tripId: asId<'TripId'>(value.tripId as string),
        label: value.label as string,
        accommodationId: asId<'ComponentOptionId'>(value.accommodationId as string),
        transportId: asId<'ComponentOptionId'>(value.transportId as string),
        activityIds: validActivityIds.length === 1
          ? [asId<'ComponentOptionId'>(validActivityIds[0] as string)]
          : [asId<'ComponentOptionId'>(validActivityIds[0] as string), asId<'ComponentOptionId'>(validActivityIds[1] as string)],
        groupCostCents: value.groupCostCents as number,
        inclusivePriceDescription: value.inclusivePriceDescription as string,
        createdAt: value.createdAt as string,
      })
}

export function validatePrivateUserConstraints(value: unknown): ValidationResult<PrivateUserConstraints> {
  if (!isRecord(value)) return fail({ path: '', message: 'private constraints must be an object' })
  const issues = collect([idValue(value.tripId, 'tripId'), idValue(value.userId, 'userId'), integer(value.maxBudgetCents, 'maxBudgetCents'), nonEmpty(value.updatedAt, 'updatedAt'), ...weights(value.weights, 'weights')])
  return issues.length > 0
    ? fail(...issues)
    : success({ tripId: asId<'TripId'>(value.tripId as string), userId: asId<'UserId'>(value.userId as string), maxBudgetCents: value.maxBudgetCents as number, weights: value.weights as PreferenceWeights, updatedAt: value.updatedAt as string })
}

export function equalShareCents(groupCostCents: number, activeMemberCount: number): number {
  if (!Number.isSafeInteger(groupCostCents) || groupCostCents < 0) throw new Error('groupCostCents must be a non-negative integer')
  if (!Number.isSafeInteger(activeMemberCount) || activeMemberCount < 1) throw new Error('activeMemberCount must be a positive integer')
  return Math.ceil(groupCostCents / activeMemberCount)
}

export function passesConservativeBudgetCheck(groupCostCents: number, activeMemberBudgetsCents: readonly number[]): boolean {
  if (activeMemberBudgetsCents.length < MIN_ACTIVE_MEMBERS || activeMemberBudgetsCents.length > MAX_ACTIVE_MEMBERS) return false
  if (activeMemberBudgetsCents.some((budget) => !Number.isSafeInteger(budget) || budget < 0)) return false
  return activeMemberBudgetsCents.every((budget) => equalShareCents(groupCostCents, activeMemberBudgetsCents.length) <= budget)
}

export function validateCandidate(value: unknown): ValidationResult<Candidate> {
  if (!isRecord(value)) return fail({ path: '', message: 'candidate must be an object' })
  const issues = collect([idValue(value.id, 'id'), idValue(value.tripId, 'tripId'), idValue(value.packageProposalId, 'packageProposalId'), integer(value.activeMemberCount, 'activeMemberCount', MIN_ACTIVE_MEMBERS, MAX_ACTIVE_MEMBERS), integer(value.estimatedShareCents, 'estimatedShareCents'), typeof value.eligible === 'boolean' ? undefined : { path: 'eligible', message: 'must be a boolean' }])
  return issues.length > 0
    ? fail(...issues)
    : success({ id: asId<'CandidateId'>(value.id as string), tripId: asId<'TripId'>(value.tripId as string), packageProposalId: asId<'PackageProposalId'>(value.packageProposalId as string), activeMemberCount: value.activeMemberCount as number, estimatedShareCents: value.estimatedShareCents as number, eligible: value.eligible as boolean })
}

export function validateRecommendation(value: unknown): ValidationResult<Recommendation> {
  if (!isRecord(value)) return fail({ path: '', message: 'recommendation must be an object' })
  const issues = collect([idValue(value.id, 'id'), idValue(value.tripId, 'tripId'), idValue(value.planVersion, 'planVersion'), idValue(value.topCandidateId, 'topCandidateId'), nonEmpty(value.generatedAt, 'generatedAt'), typeof value.stale === 'boolean' ? undefined : { path: 'stale', message: 'must be a boolean' }])
  if (!Array.isArray(value.alternativeCandidateIds)) issues.push({ path: 'alternativeCandidateIds', message: 'must be an array' })
  else value.alternativeCandidateIds.forEach((id, index) => {
    const problem = idValue(id, 'alternativeCandidateIds[' + index + ']')
    if (problem) issues.push(problem)
    if (id === value.topCandidateId) issues.push({ path: 'alternativeCandidateIds[' + index + ']', message: 'must not repeat the top candidate' })
  })
  return issues.length > 0
    ? fail(...issues)
    : success({ id: asId<'RecommendationId'>(value.id as string), tripId: asId<'TripId'>(value.tripId as string), planVersion: asId<'PlanVersion'>(value.planVersion as string), topCandidateId: asId<'CandidateId'>(value.topCandidateId as string), alternativeCandidateIds: (value.alternativeCandidateIds as string[]).map((id) => asId<'CandidateId'>(id)), generatedAt: value.generatedAt as string, stale: value.stale as boolean })
}

export function validateApprovalRound(value: unknown): ValidationResult<ApprovalRound> {
  if (!isRecord(value)) return fail({ path: '', message: 'approval round must be an object' })
  const issues = collect([idValue(value.id, 'id'), idValue(value.tripId, 'tripId'), idValue(value.planVersion, 'planVersion'), value.disclosure === 'named' || value.disclosure === 'private' ? undefined : { path: 'disclosure', message: 'must be named or private' }, value.status === 'open' || value.status === 'agreed' || value.status === 'changes_requested' || value.status === 'expired' ? undefined : { path: 'status', message: 'has an invalid status' }, dateValue(value.openedAt, 'openedAt'), value.closedAt === undefined ? undefined : dateValue(value.closedAt, 'closedAt')])
  if (value.status === 'open' && value.closedAt !== undefined) issues.push({ path: 'closedAt', message: 'must be absent while open' })
  if (value.status !== 'open' && value.closedAt === undefined) issues.push({ path: 'closedAt', message: 'is required after closing' })
  return issues.length > 0
    ? fail(...issues)
    : success({ id: asId<'ApprovalRoundId'>(value.id as string), tripId: asId<'TripId'>(value.tripId as string), planVersion: asId<'PlanVersion'>(value.planVersion as string), disclosure: value.disclosure as ApprovalDisclosure, status: value.status as ApprovalRoundStatus, openedAt: value.openedAt as string, ...(value.closedAt === undefined ? {} : { closedAt: value.closedAt as string }) })
}

export function validateBallot(value: unknown): ValidationResult<Ballot> {
  if (!isRecord(value)) return fail({ path: '', message: 'ballot must be an object' })
  const issues = collect([idValue(value.id, 'id'), idValue(value.roundId, 'roundId'), idValue(value.tripId, 'tripId'), idValue(value.memberId, 'memberId'), value.decision === 'approve' || value.decision === 'request_changes' ? undefined : { path: 'decision', message: 'must be approve or request_changes' }, dateValue(value.submittedAt, 'submittedAt')])
  return issues.length > 0
    ? fail(...issues)
    : success({ id: asId<'BallotId'>(value.id as string), roundId: asId<'ApprovalRoundId'>(value.roundId as string), tripId: asId<'TripId'>(value.tripId as string), memberId: asId<'UserId'>(value.memberId as string), decision: value.decision as BallotDecision, submittedAt: value.submittedAt as string })
}

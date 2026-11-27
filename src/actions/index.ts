import type { ActionHandler } from 'deepspace/worker'
import type { Env } from '../../worker'
import { createOptionAction } from './create-option.js'
import { createTripAction } from './create-trip.js'
import { createInviteAction, redeemInviteAction } from './invitations.js'
import { archiveOptionAction, updateOptionAction } from './update-option.js'
import { revokeInviteAction } from './revoke-invite.js'
import { getTripOverviewAction } from './trip-overview.js'
import { savePrivateConstraintsAction } from './private-constraints.js'
import { generateRecommendationAction } from './generate-recommendation.js'

export const actions: Record<string, ActionHandler<Env>> = {
  createOption: createOptionAction,
  createTrip: createTripAction,
  createInvite: createInviteAction,
  redeemInvite: redeemInviteAction,
  updateOption: updateOptionAction,
  archiveOption: archiveOptionAction,
  revokeInvite: revokeInviteAction,
  getTripOverview: getTripOverviewAction,
  savePrivateConstraints: savePrivateConstraintsAction,
  generateRecommendation: generateRecommendationAction,
}

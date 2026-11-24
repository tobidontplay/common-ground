import type { ActionHandler } from 'deepspace/worker'
import type { Env } from '../../worker'
import { savePrivateConstraintsAction } from './private-constraints.js'

export const actions: Record<string, ActionHandler<Env>> = {
  savePrivateConstraints: savePrivateConstraintsAction,
}

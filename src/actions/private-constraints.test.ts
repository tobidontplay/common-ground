import { describe, expect, it, vi } from 'vitest'
import type { ActionContext, ActionTools } from 'deepspace/worker'
import type { Env } from '../../worker.js'
import { savePrivateConstraintsAction } from './private-constraints.js'

function context(
  userId: string,
  params: Record<string, unknown>,
  tools: ActionTools,
): ActionContext<Env> {
  return { userId, params, tools, env: {} as Env, callerJwt: 'test-jwt' }
}

function fakeTools(options: {
  membership?: { tripId: string; userId: string; role: 'organizer' | 'member'; status: 'active' }
  existingId?: string
  membershipFails?: boolean
  constraintsQueryFails?: boolean
  writeFails?: boolean
}) {
  const query = vi.fn(async (collection: string) => {
    if (collection === 'trip_members') {
      if (options.membershipFails) return { success: false as const, error: 'membership lookup failed' }
      return {
        success: true as const,
        data: {
          records: options.membership
            ? [{ recordId: 'membership-1', data: options.membership }]
            : [],
          count: options.membership ? 1 : 0,
        },
      }
    }
    if (options.constraintsQueryFails) return { success: false as const, error: 'constraints lookup failed' }
    return {
      success: true as const,
      data: {
        records: options.existingId
          ? [{ recordId: options.existingId, data: {} }]
          : [],
        count: options.existingId ? 1 : 0,
      },
    }
  })
  const create = vi.fn(async () =>
    options.writeFails
      ? { success: false as const, error: 'write failed' }
      : { success: true as const, data: { recordId: 'constraints-1' } },
  )
  const update = vi.fn(async (..._args: unknown[]) =>
    options.writeFails
      ? { success: false as const, error: 'write failed' }
      : { success: true as const, data: { recordId: options.existingId ?? 'constraints-1' } },
  )
  return { query, create, update } as unknown as ActionTools & {
    query: typeof query
    create: typeof create
    update: typeof update
  }
}

const validParams = {
  tripId: 'trip-1',
  maxBudgetCents: 70000,
  weights: { comfort: 40, convenience: 30, experience: 30 },
}

describe('savePrivateConstraintsAction', () => {
  it('derives userId from the signed-in action context and creates a redacted result', async () => {
    const tools = fakeTools({ membership: { tripId: 'trip-1', userId: 'alice', role: 'member', status: 'active' } })
    const result = await savePrivateConstraintsAction(context('alice', validParams, tools))

    expect(result.success).toBe(true)
    expect(result).toMatchObject({ data: { tripId: 'trip-1' } })
    expect(result).not.toHaveProperty('data.maxBudgetCents')
    expect(tools.query).toHaveBeenNthCalledWith(1, 'trip_members', {
      where: { tripId: 'trip-1', userId: 'alice', status: 'active' },
      limit: 1,
    })
    expect(tools.create).toHaveBeenCalledWith('private_constraints', expect.objectContaining({
      tripId: 'trip-1',
      userId: 'alice',
      maxBudgetCents: 70000,
    }))
  })

  it('rejects a caller without active membership before reading private constraints', async () => {
    const tools = fakeTools({})
    const result = await savePrivateConstraintsAction(context('bob', validParams, tools))

    expect(result).toEqual({ success: false, error: 'Active trip membership is required' })
    expect(tools.query).toHaveBeenCalledTimes(1)
    expect(tools.query).toHaveBeenCalledWith('trip_members', expect.anything())
    expect(tools.create).not.toHaveBeenCalled()
  })

  it('rejects invalid weights and budgets without writing', async () => {
    const tools = fakeTools({ membership: { tripId: 'trip-1', userId: 'alice', role: 'member', status: 'active' } })
    const result = await savePrivateConstraintsAction(context('alice', {
      ...validParams,
      maxBudgetCents: 70001.5,
      weights: { comfort: 40, convenience: 30, experience: 31 },
    }, tools))

    expect(result.success).toBe(false)
    expect(tools.create).not.toHaveBeenCalled()
    expect(tools.update).not.toHaveBeenCalled()
  })

  it('updates the existing row without changing immutable identity fields', async () => {
    const tools = fakeTools({
      membership: { tripId: 'trip-1', userId: 'alice', role: 'member', status: 'active' },
      existingId: 'constraints-1',
    })
    await savePrivateConstraintsAction(context('alice', validParams, tools))

    expect(tools.update).toHaveBeenCalledWith('private_constraints', 'constraints-1', expect.objectContaining({
      maxBudgetCents: 70000,
      comfortWeight: 40,
      convenienceWeight: 30,
      experienceWeight: 30,
    }))
    expect(tools.update.mock.calls[0]?.[2]).not.toHaveProperty('userId')
    expect(tools.update.mock.calls[0]?.[2]).not.toHaveProperty('tripId')
  })

  it('fails closed when the membership or private-row lookup fails', async () => {
    const membershipFailure = await savePrivateConstraintsAction(context('alice', validParams, fakeTools({ membershipFails: true })))
    expect(membershipFailure).toEqual({ success: false, error: 'Trip membership lookup failed' })

    const constraintsFailure = await savePrivateConstraintsAction(context('alice', validParams, fakeTools({
      membership: { tripId: 'trip-1', userId: 'alice', role: 'member', status: 'active' },
      constraintsQueryFails: true,
    })))
    expect(constraintsFailure).toEqual({ success: false, error: 'Private constraints lookup failed' })
  })
})

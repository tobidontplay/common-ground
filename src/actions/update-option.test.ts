import { describe, expect, it, vi } from 'vitest'
import type { ActionTools } from 'deepspace/worker'
import { archiveOptionAction, updateOptionAction } from './update-option.js'

function context(params: Record<string, unknown>, tools: ActionTools) {
  return { userId: 'alice', params, tools, env: {} as never, callerJwt: 'test-token' }
}

function toolsFor(role: 'organizer' | 'member' = 'organizer') {
  return {
    query: vi.fn(async () => ({ success: true as const, data: { records: [{ recordId: 'm1', data: { tripId: 'trip-1', userId: 'alice', role, status: 'active' } }], count: 1 } })),
    get: vi.fn(async () => ({ success: true as const, data: { record: { recordId: 'option-1', data: { tripId: 'trip-1', status: 'active' } } } })),
    update: vi.fn(async () => ({ success: true as const, data: { recordId: 'option-1' } })),
  } as unknown as ActionTools & { query: ReturnType<typeof vi.fn>; get: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> }
}

const validUpdate = { tripId: 'trip-1', optionId: 'option-1', title: 'Updated stay', description: 'Updated description', groupCostCents: 130000, inclusivePriceDescription: 'Estimated group price', comfort: 9, convenience: 8, experience: 9 }

describe('updateOptionAction', () => {
  it('updates only mutable option fields for an organizer', async () => {
    const tools = toolsFor()
    const result = await updateOptionAction(context(validUpdate, tools))
    expect(result).toEqual({ success: true, data: { optionId: 'option-1', tripId: 'trip-1' } })
    expect(tools.update).toHaveBeenCalledWith('trip_options', 'option-1', expect.objectContaining({ title: 'Updated stay', groupCostCents: 130000 }))
  })

  it('rejects a regular member without reading the option', async () => {
    const tools = toolsFor('member')
    const result = await updateOptionAction(context(validUpdate, tools))
    expect(result).toEqual({ success: false, error: 'Organizer access is required to manage trip options' })
    expect(tools.get).not.toHaveBeenCalled()
  })
})

describe('archiveOptionAction', () => {
  it('archives an option instead of deleting its history', async () => {
    const tools = toolsFor()
    const result = await archiveOptionAction(context({ tripId: 'trip-1', optionId: 'option-1' }, tools))
    expect(result).toEqual({ success: true, data: { optionId: 'option-1', tripId: 'trip-1', status: 'archived' } })
    expect(tools.update).toHaveBeenCalledWith('trip_options', 'option-1', { status: 'archived' })
  })
})

import { describe, expect, it } from 'vitest'
import { USERS_COLUMNS } from 'deepspace/schema'
import { schemas } from '../schemas'
import { usersSchema } from './users-schema'
import { tripSchemas } from './trips-schema'

const byName = (name: string) => schemas.find((schema) => schema.name === name)

describe('Common Ground schema registration', () => {
  it('keeps the seeded users collection and adds every trip collection', () => {
    expect(usersSchema.columns).toEqual(USERS_COLUMNS)
    expect(tripSchemas.map((schema) => schema.name)).toEqual([
      'trips',
      'trip_members',
      'trip_options',
      'private_constraints',
      'recommendations',
      'invitations',
      'approval_rounds',
      'approval_ballots',
    ])
  })

  it('does not expose sensitive rows to every authenticated member', () => {
    for (const name of ['private_constraints', 'approval_ballots', 'invitations']) {
      expect(byName(name)?.permissions.member?.read).not.toBe(true)
    }
    for (const name of ['trips', 'trip_members', 'trip_options', 'recommendations', 'approval_rounds']) {
      expect(byName(name)?.permissions.member?.read).toBe('shared')
      expect(byName(name)?.collaboratorsField).toBe('collaborators')
    }
  })

  it('uses owner-bound unique rows for private constraints and ballots', () => {
    const constraints = byName('private_constraints')
    const ballots = byName('approval_ballots')
    expect(constraints?.ownerField).toBe('userId')
    expect(constraints?.uniqueOn).toEqual(['tripId', 'userId'])
    expect(constraints?.columns.find((column) => column.name === 'userId')).toMatchObject({ userBound: true, immutable: true })
    expect(ballots?.ownerField).toBe('userId')
    expect(ballots?.uniqueOn).toEqual(['roundId', 'userId'])
    expect(ballots?.columns.find((column) => column.name === 'userId')).toMatchObject({ userBound: true, immutable: true })
  })

  it('keeps membership and shared-data writes behind guarded server operations', () => {
    for (const name of ['trip_members', 'trip_options', 'recommendations', 'invitations', 'approval_rounds', 'approval_ballots']) {
      const permissions = byName(name)?.permissions.member
      expect(permissions?.create).toBe(false)
      expect(permissions?.update).toBe(false)
      expect(permissions?.delete).toBe(false)
    }
    expect(byName('trips')?.permissions.member?.writableFields).not.toContain('collaborators')
    expect(byName('trips')?.permissions.member?.writableFields).not.toContain('ownerId')
  })
})

describe('local schema warning checks', () => {
  it('has no duplicate names, missing owner fields, or invalid unique fields', () => {
    const names = new Set<string>()
    const warnings: string[] = []
    for (const schema of schemas) {
      if (names.has(schema.name)) warnings.push(schema.name + ': duplicate collection name')
      names.add(schema.name)
      if (schema.ownerField) {
        const ownerColumn = schema.columns.find((column) => column.name === schema.ownerField)
        if (!ownerColumn) warnings.push(schema.name + ': ownerField column is missing')
        else if (!ownerColumn.userBound) warnings.push(schema.name + ': ownerField is not userBound')
      }
      for (const uniqueField of schema.uniqueOn ?? []) {
        if (!schema.columns.some((column) => column.name === uniqueField)) {
          warnings.push(schema.name + ': uniqueOn field is missing')
        }
      }
    }
    expect(warnings).toEqual([])
  })
})

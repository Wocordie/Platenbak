// @vitest-environment node
import 'fake-indexeddb/auto'

import { beforeEach, describe, expect, it } from 'vitest'

import { db } from './dexie'
import { createRecord, getRecord, listRecords, softDeleteRecord, updateRecord, type RecordInput } from './records'

const MISSING_ID = '00000000-0000-4000-8000-000000000000'

function input(overrides: Partial<RecordInput> = {}): RecordInput {
  return { artist: 'Björk', title: 'Homogenic', genres: ['electronic'], tracks: [], ...overrides }
}

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('createRecord', () => {
  it('stores a record with generated id, timestamps and dirty flag', async () => {
    const created = await createRecord(input())

    expect(created.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
    expect(created.createdAt).toBe(created.updatedAt)
    expect(new Date(created.createdAt).toISOString()).toBe(created.createdAt)
    expect(created.deletedAt).toBeNull()
    expect(created.dirty).toBe(true)
    expect(created.artistNorm).toBe('bjork')
    expect(created.titleNorm).toBe('homogenic')

    const stored = await db.records.get(created.id)
    expect(stored?.dirty).toBe(true)
  })
})

describe('updateRecord', () => {
  it('applies changes, bumps updatedAt and recomputes normalized fields', async () => {
    const created = await createRecord(input())

    const updated = await updateRecord(created.id, { title: 'Homogenic (Remastered)', year: 1997 })

    expect(updated.title).toBe('Homogenic (Remastered)')
    expect(updated.year).toBe(1997)
    expect(updated.artist).toBe('Björk')
    expect(updated.updatedAt >= created.createdAt).toBe(true)
    expect(updated.dirty).toBe(true)
    expect(updated.titleNorm).toBe('homogenic (remastered)')

    const stored = await db.records.get(created.id)
    expect(stored?.title).toBe('Homogenic (Remastered)')
  })

  it('throws for an unknown id', async () => {
    await expect(updateRecord(MISSING_ID, { title: 'Ghost' })).rejects.toThrow()
  })
})

describe('softDeleteRecord', () => {
  it('stamps deletedAt, keeps the row and flags it dirty', async () => {
    const created = await createRecord(input())

    await softDeleteRecord(created.id)

    const stored = await db.records.get(created.id)
    expect(stored?.deletedAt).not.toBeNull()
    expect(stored?.dirty).toBe(true)
  })

  it('throws for an unknown id', async () => {
    await expect(softDeleteRecord(MISSING_ID)).rejects.toThrow()
  })
})

describe('getRecord', () => {
  it('returns the stored record, or undefined when absent', async () => {
    const created = await createRecord(input())

    expect((await getRecord(created.id))?.artist).toBe('Björk')
    await expect(getRecord(MISSING_ID)).resolves.toBeUndefined()
  })
})

describe('listRecords', () => {
  it('sorts by artist, then year (missing last), then title', async () => {
    await createRecord(input({ artist: 'Björk', title: 'Debut' }))
    await createRecord(input({ artist: 'Björk', title: 'Homogenic', year: 1997 }))
    await createRecord(input({ artist: 'Björk', title: 'Hyperballad', year: 1995 }))
    await createRecord(input({ artist: 'a-ha', title: 'Hunting High and Low' }))
    await createRecord(input({ artist: 'Aphex Twin', title: 'Selected Ambient Works 85–92' }))

    const list = await listRecords()
    expect(list.map((r) => `${r.artist} – ${r.title}`)).toEqual([
      'a-ha – Hunting High and Low',
      'Aphex Twin – Selected Ambient Works 85–92',
      'Björk – Hyperballad',
      'Björk – Homogenic',
      'Björk – Debut',
    ])
  })

  it('excludes soft-deleted records', async () => {
    const kept = await createRecord(input({ artist: 'Kept' }))
    const removed = await createRecord(input({ artist: 'Removed' }))

    await softDeleteRecord(removed.id)

    expect((await listRecords()).map((r) => r.id)).toEqual([kept.id])
  })

  it('returns an empty list for an empty database', async () => {
    await expect(listRecords()).resolves.toEqual([])
  })
})

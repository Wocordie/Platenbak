import { expect, it } from 'vitest'

import { RecordSchema, SyncPullResponseSchema, SyncPushSchema } from './index'

const goodRecord = {
  id: '123e4567-e89b-4f2a-a1c3-0d1e2f3a4b5c',
  artist: 'Björk',
  title: 'Homogenic',
  year: 1997,
  genres: ['electronic', 'experimental'],
  tracks: [
    { id: '2a7c8d9e-1f3b-4c5d-8e6f-7a8b9c0d1e2f', side: 'A', number: 1, title: 'Vespertine' },
    { id: '9b8c7d6e-5f4a-4321-b0c1-d2e3f4a5b6c7', side: 'A', number: 2, title: 'Jóga' },
  ],
  createdAt: '2026-11-27T10:00:00.000Z',
  updatedAt: '2026-11-27T11:30:00.000Z',
  deletedAt: null,
}

const goodPhoto = {
  id: 'f0e1d2c3-b4a5-4968-8796-a5b4c3d2e1f0',
  recordId: goodRecord.id,
  kind: 'front' as const,
  mime: 'image/jpeg',
  width: 1600,
  height: 1200,
  createdAt: '2026-11-27T10:05:00.000Z',
  updatedAt: '2026-11-27T10:05:00.000Z',
  deletedAt: null,
}

it('accepts a valid record', () => {
  expect(RecordSchema.parse(goodRecord)).toEqual(goodRecord)
})

it('rejects a record missing artist', () => {
  expect(() => RecordSchema.parse({ ...goodRecord, artist: undefined })).toThrow()
})

it('rejects a record missing title', () => {
  expect(() => RecordSchema.parse({ ...goodRecord, title: undefined })).toThrow()
})

it('rejects a record with invalid dates', () => {
  expect(() => RecordSchema.parse({ ...goodRecord, createdAt: 'not-a-date' })).toThrow()
  expect(() => RecordSchema.parse({ ...goodRecord, updatedAt: '27/11/2026' })).toThrow()
})

it('validates sync push and pull response shapes', () => {
  expect(SyncPushSchema.parse({ records: [goodRecord], photos: [goodPhoto] })).toEqual({
    records: [goodRecord],
    photos: [goodPhoto],
  })
  expect(SyncPullResponseSchema.parse({ records: [], photos: [], cursor: 42 })).toEqual({
    records: [],
    photos: [],
    cursor: 42,
  })
})

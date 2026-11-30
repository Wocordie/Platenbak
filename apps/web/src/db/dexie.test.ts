// @vitest-environment node
import 'fake-indexeddb/auto'

import { expect, it } from 'vitest'

import { db } from './dexie'

it('opens the database and stores a record with a photo blob', async () => {
  const now = new Date().toISOString()

  await db.records.put({
    id: '123e4567-e89b-4f2a-a1c3-0d1e2f3a4b5c',
    artist: 'Björk',
    title: 'Homogenic',
    year: 1997,
    genres: ['electronic'],
    tracks: [],
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    artistNorm: 'bjork',
    titleNorm: 'homogenic',
    dirty: true,
  })

  await db.photos.put({
    id: 'f0e1d2c3-b4a5-4968-8796-a5b4c3d2e1f0',
    recordId: '123e4567-e89b-4f2a-a1c3-0d1e2f3a4b5c',
    kind: 'front',
    mime: 'image/jpeg',
    width: 1600,
    height: 1200,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    blob: new Blob(['fake-jpeg-bytes'], { type: 'image/jpeg' }),
    thumbBlob: new Blob(['fake-thumb-bytes'], { type: 'image/jpeg' }),
    uploaded: false,
  })

  const record = await db.records.get('123e4567-e89b-4f2a-a1c3-0d1e2f3a4b5c')
  expect(record?.artist).toBe('Björk')

  const photo = await db.photos.get('f0e1d2c3-b4a5-4968-8796-a5b4c3d2e1f0')
  expect(photo?.blob).toBeInstanceOf(Blob)
})

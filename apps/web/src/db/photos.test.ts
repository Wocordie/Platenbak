// @vitest-environment node
import 'fake-indexeddb/auto'

import { beforeEach, describe, expect, it, vi } from 'vitest'

import * as imageModule from '../lib/image'
import { db } from './dexie'
import { createRecord } from './records'
import { addPhoto, getPhotoBlob, getThumbBlob, listPhotosForRecord, setCover, softDeletePhoto } from './photos'

vi.mock('../lib/image', () => ({
  processImage: vi.fn(),
}))

const mockProcessImage = vi.mocked(imageModule.processImage)

function fakeFile(): Blob {
  return new Blob(['source-image-bytes'], { type: 'image/png' })
}

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
  mockProcessImage.mockReset()
  mockProcessImage.mockResolvedValue({
    full: new Blob(['full-bytes'], { type: 'image/jpeg' }),
    thumb: new Blob(['thumb-bytes'], { type: 'image/jpeg' }),
    width: 1600,
    height: 1200,
  })
})

describe('addPhoto', () => {
  it('processes the file and stores metadata plus both blobs', async () => {
    const file = fakeFile()

    const photo = await addPhoto('rec-1', 'front', file)

    expect(mockProcessImage).toHaveBeenCalledTimes(1)
    expect(mockProcessImage.mock.calls[0]?.[0]).toBe(file)

    expect(photo.recordId).toBe('rec-1')
    expect(photo.kind).toBe('front')
    expect(photo.mime).toBe('image/jpeg')
    expect(photo.width).toBe(1600)
    expect(photo.height).toBe(1200)
    expect(photo.createdAt).toBe(photo.updatedAt)
    expect(photo.deletedAt).toBeNull()
    expect(photo.uploaded).toBe(false)

    const stored = await db.photos.get(photo.id)
    expect(stored?.blob).toBeInstanceOf(Blob)
    expect(stored?.thumbBlob).toBeInstanceOf(Blob)
  })
})

describe('getPhotoBlob / getThumbBlob', () => {
  it('returns the stored blobs, or undefined for an unknown id', async () => {
    const photo = await addPhoto('rec-1', 'back', fakeFile())

    expect(await getPhotoBlob(photo.id)).toBeInstanceOf(Blob)
    expect(await getThumbBlob(photo.id)).toBeInstanceOf(Blob)
    await expect(getPhotoBlob('00000000-0000-4000-8000-000000000000')).resolves.toBeUndefined()
    await expect(getThumbBlob('00000000-0000-4000-8000-000000000000')).resolves.toBeUndefined()
  })
})

describe('listPhotosForRecord', () => {
  it('returns only the record own photos, excluding soft-deleted ones', async () => {
    await addPhoto('rec-2', 'front', fakeFile())
    const kept = await addPhoto('rec-1', 'front', fakeFile())
    const removed = await addPhoto('rec-1', 'back', fakeFile())

    await softDeletePhoto(removed.id)

    const list = await listPhotosForRecord('rec-1')
    expect(list.map((p) => p.id)).toEqual([kept.id])
    await expect(listPhotosForRecord('rec-3')).resolves.toEqual([])
  })
})

describe('softDeletePhoto', () => {
  it('stamps deletedAt and updatedAt, keeping the row', async () => {
    const photo = await addPhoto('rec-1', 'front', fakeFile())

    await softDeletePhoto(photo.id)

    const stored = await db.photos.get(photo.id)
    expect(stored?.deletedAt).not.toBeNull()
    expect(stored && stored.updatedAt >= photo.createdAt).toBe(true)
  })

  it('throws for an unknown id', async () => {
    await expect(softDeletePhoto('00000000-0000-4000-8000-000000000000')).rejects.toThrow()
  })
})

describe('setCover', () => {
  it('sets the record coverPhotoId and flags the record dirty', async () => {
    const record = await createRecord({ artist: 'Björk', title: 'Homogenic', genres: [], tracks: [] })
    const photo = await addPhoto(record.id, 'front', fakeFile())

    await setCover(record.id, photo.id)

    const stored = await db.records.get(record.id)
    expect(stored?.coverPhotoId).toBe(photo.id)
    expect(stored?.dirty).toBe(true)
  })

  it('throws when the photo belongs to another record', async () => {
    const record = await createRecord({ artist: 'Björk', title: 'Homogenic', genres: [], tracks: [] })
    const foreign = await addPhoto('rec-other', 'front', fakeFile())

    await expect(setCover(record.id, foreign.id)).rejects.toThrow()
  })

  it('throws for an unknown photo', async () => {
    const record = await createRecord({ artist: 'Björk', title: 'Homogenic', genres: [], tracks: [] })

    await expect(setCover(record.id, '00000000-0000-4000-8000-000000000000')).rejects.toThrow()
  })
})

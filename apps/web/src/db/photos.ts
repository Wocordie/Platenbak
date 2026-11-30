import type { PhotoMeta } from 'shared'

import { processImage } from '../lib/image'
import { db, type LocalPhoto } from './dexie'
import { updateRecord } from './records'

type PhotoKind = PhotoMeta['kind']

function now(): string {
  return new Date().toISOString()
}

/** Process an image file and store it as a photo of the record. */
export async function addPhoto(recordId: string, kind: PhotoKind, file: Blob): Promise<LocalPhoto> {
  const image = await processImage(file)
  const timestamp = now()

  const photo: LocalPhoto = {
    id: crypto.randomUUID(),
    recordId,
    kind,
    mime: 'image/jpeg',
    width: image.width,
    height: image.height,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
    blob: image.full,
    thumbBlob: image.thumb,
    uploaded: false,
  }
  await db.photos.put(photo)
  return photo
}

/** The stored full-size image of a photo, or undefined when absent. */
export async function getPhotoBlob(photoId: string): Promise<Blob | undefined> {
  return (await db.photos.get(photoId))?.blob
}

/** The stored thumbnail of a photo, or undefined when absent. */
export async function getThumbBlob(photoId: string): Promise<Blob | undefined> {
  return (await db.photos.get(photoId))?.thumbBlob
}

/** All non-deleted photos of a record, in storage (insertion) order. */
export async function listPhotosForRecord(recordId: string): Promise<LocalPhoto[]> {
  const photos = await db.photos.where('recordId').equals(recordId).toArray()
  return photos.filter((p) => p.deletedAt === null)
}

/** Soft-delete a photo: stamp deletedAt and keep the row so sync can propagate it. */
export async function softDeletePhoto(photoId: string): Promise<void> {
  const photo = await db.photos.get(photoId)
  if (!photo) throw new Error(`Photo ${photoId} not found`)

  await db.photos.put({
    ...photo,
    deletedAt: now(),
    updatedAt: now(),
  })
}

/** Make a photo the cover of its record. */
export async function setCover(recordId: string, photoId: string): Promise<void> {
  const photo = await db.photos.get(photoId)
  if (!photo || photo.recordId !== recordId) {
    throw new Error(`Photo ${photoId} does not belong to record ${recordId}`)
  }

  await updateRecord(recordId, { coverPhotoId: photoId })
}

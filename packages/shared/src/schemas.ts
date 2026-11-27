import { z } from 'zod'

const uuid = z.string().uuid()
const isoDate = z.string().datetime()

export const TrackSchema = z.object({
  id: uuid,
  side: z.string().min(1),
  number: z.number().int(),
  title: z.string().min(1),
})

export const RecordSchema = z.object({
  id: uuid,
  artist: z.string().min(1),
  title: z.string().min(1),
  year: z.number().int().optional(),
  genres: z.array(z.string()),
  notes: z.string().optional(),
  tracks: z.array(TrackSchema),
  coverPhotoId: uuid.optional(),
  createdAt: isoDate,
  updatedAt: isoDate,
  deletedAt: isoDate.nullable(),
})

export const PhotoMetaSchema = z.object({
  id: uuid,
  recordId: uuid,
  kind: z.enum(['front', 'back', 'other']),
  mime: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  createdAt: isoDate,
  updatedAt: isoDate,
  deletedAt: isoDate.nullable(),
})

export const SyncPushSchema = z.object({
  records: RecordSchema.array(),
  photos: PhotoMetaSchema.array(),
})

export const SyncPullResponseSchema = z.object({
  records: RecordSchema.array(),
  photos: PhotoMetaSchema.array(),
  cursor: z.number().int(),
})

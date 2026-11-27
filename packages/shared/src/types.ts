import type { z } from 'zod'

import type {
  PhotoMetaSchema,
  RecordSchema,
  SyncPullResponseSchema,
  SyncPushSchema,
  TrackSchema,
} from './schemas'

export type Track = z.infer<typeof TrackSchema>
export type Record = z.infer<typeof RecordSchema>
export type PhotoMeta = z.infer<typeof PhotoMetaSchema>
export type SyncPush = z.infer<typeof SyncPushSchema>
export type SyncPullResponse = z.infer<typeof SyncPullResponseSchema>

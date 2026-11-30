import Dexie, { type Table } from 'dexie'

import type { PhotoMeta, Record } from 'shared'

/** A record row with web-only extras: normalized search fields and the sync dirty flag. */
export interface LocalRecord extends Record {
  artistNorm: string
  titleNorm: string
  dirty: boolean
}

/** A photo row with web-only extras: the stored full-size and thumbnail blobs, plus the upload flag. */
export interface LocalPhoto extends PhotoMeta {
  /** Full-size image (long edge ≤ 1600px, JPEG). */
  blob: Blob
  /** Thumbnail (long edge ≤ 400px, JPEG). */
  thumbBlob: Blob
  uploaded: boolean
}

/** A key/value entry for app settings and the sync cursor. */
export interface MetaEntry {
  key: string
  value: unknown
}

interface PlatenbakDB extends Dexie {
  records: Table<LocalRecord, string>
  photos: Table<LocalPhoto, string>
  meta: Table<MetaEntry, string>
}

export const db = new Dexie('platenbak') as PlatenbakDB

db.version(1).stores({
  records: 'id, artistNorm, titleNorm, updatedAt, dirty',
  photos: 'id, recordId, updatedAt, uploaded',
  meta: 'key',
})

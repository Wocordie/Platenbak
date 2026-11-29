import { normalize } from 'shared'

import { db, type LocalRecord } from './dexie'

/** User-editable fields of a record. The repository fills in id, timestamps and web-only extras. */
export type RecordInput = Omit<
  LocalRecord,
  'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'artistNorm' | 'titleNorm' | 'dirty'
>

function now(): string {
  return new Date().toISOString()
}

/** Sort key for an optional year: records without a year sort last within the same artist. */
function yearKey(year: number | undefined): number {
  return year ?? Number.MAX_SAFE_INTEGER
}

function compareRecords(a: LocalRecord, b: LocalRecord): number {
  if (a.artistNorm !== b.artistNorm) return a.artistNorm < b.artistNorm ? -1 : 1
  const ay = yearKey(a.year)
  const by = yearKey(b.year)
  if (ay !== by) return ay < by ? -1 : 1
  if (a.titleNorm !== b.titleNorm) return a.titleNorm < b.titleNorm ? -1 : 1
  return 0
}

/** Create a record, normalized for search and flagged dirty for sync. */
export async function createRecord(input: RecordInput): Promise<LocalRecord> {
  const timestamp = now()
  const record: LocalRecord = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
    artistNorm: normalize(input.artist),
    titleNorm: normalize(input.title),
    dirty: true,
  }
  await db.records.put(record)
  return record
}

/** Apply partial changes to an existing record. */
export async function updateRecord(id: string, changes: Partial<RecordInput>): Promise<LocalRecord> {
  const existing = await db.records.get(id)
  if (!existing) throw new Error(`Record ${id} not found`)

  const record: LocalRecord = {
    ...existing,
    ...changes,
    updatedAt: now(),
    artistNorm: normalize(changes.artist ?? existing.artist),
    titleNorm: normalize(changes.title ?? existing.title),
    dirty: true,
  }
  await db.records.put(record)
  return record
}

/** Soft-delete: stamp deletedAt and keep the row so sync can propagate it. */
export async function softDeleteRecord(id: string): Promise<void> {
  const existing = await db.records.get(id)
  if (!existing) throw new Error(`Record ${id} not found`)

  await db.records.put({
    ...existing,
    deletedAt: now(),
    updatedAt: now(),
    dirty: true,
  })
}

/** Fetch one record by id (including soft-deleted ones). */
export async function getRecord(id: string): Promise<LocalRecord | undefined> {
  return db.records.get(id)
}

/** All non-deleted records, sorted by artistNorm then year (missing last) then titleNorm. */
export async function listRecords(): Promise<LocalRecord[]> {
  const all = await db.records.toArray()
  return all.filter((r) => r.deletedAt === null).sort(compareRecords)
}

import type { Record } from './types'

/** Lowercase, strip diacritics, trim and collapse whitespace. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
}

/**
 * True when every whitespace-separated token of `query` is a substring of the
 * record's artist, title or any genre. An empty query matches everything.
 */
export function matchesQuery(record: Record, query: string): boolean {
  const q = normalize(query)
  if (q === '') return true

  const haystacks = [record.artist, record.title, ...record.genres].map(normalize)
  return q.split(' ').every((token) => haystacks.some((h) => h.includes(token)))
}

import { expect, it } from 'vitest'

import type { Record } from './types'
import { matchesQuery, normalize } from './normalize'

const record: Record = {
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

it('normalize lowercases, strips diacritics, trims and collapses spaces', () => {
  expect(normalize('Björk ')).toBe('bjork')
  expect(normalize('  THE   STONE  ')).toBe('the stone')
})

it('matchesQuery is case- and diacritic-insensitive', () => {
  expect(matchesQuery(record, 'BJÖRK')).toBe(true)
  expect(matchesQuery(record, 'homogenic')).toBe(true)
})

it('matchesQuery requires every token to match', () => {
  expect(matchesQuery(record, 'bjork homogenic')).toBe(true)
  expect(matchesQuery(record, 'bjork nonexistent')).toBe(false)
})

it('matchesQuery matches on genres', () => {
  expect(matchesQuery(record, 'electronic')).toBe(true)
})

it('matchesQuery matches everything for an empty query', () => {
  expect(matchesQuery(record, '')).toBe(true)
  expect(matchesQuery(record, '   ')).toBe(true)
})

import { describe, expect, it } from 'vitest'

import { computeFullSize, computeThumbSize, scaleToMaxEdge } from './image'

describe('scaleToMaxEdge', () => {
  it('scales landscape images down so the long edge equals the limit', () => {
    expect(scaleToMaxEdge({ width: 4000, height: 3000 }, 1600)).toEqual({ width: 1600, height: 1200 })
  })

  it('scales portrait images down so the long edge equals the limit', () => {
    expect(scaleToMaxEdge({ width: 3000, height: 4000 }, 1600)).toEqual({ width: 1200, height: 1600 })
  })

  it('does not upscale images already within the limit', () => {
    expect(scaleToMaxEdge({ width: 800, height: 600 }, 1600)).toEqual({ width: 800, height: 600 })
    expect(scaleToMaxEdge({ width: 1600, height: 900 }, 1600)).toEqual({ width: 1600, height: 900 })
  })

  it('rounds fractional results and keeps at least one pixel', () => {
    expect(scaleToMaxEdge({ width: 3201, height: 1601 }, 1600)).toEqual({ width: 1600, height: 800 })
    expect(scaleToMaxEdge({ width: 4802, height: 1 }, 1600)).toEqual({ width: 1600, height: 1 })
  })
})

describe('computeFullSize', () => {
  it('caps the long edge at 1600px', () => {
    expect(computeFullSize({ width: 4032, height: 3024 })).toEqual({ width: 1600, height: 1200 })
    expect(computeFullSize({ width: 3024, height: 4032 })).toEqual({ width: 1200, height: 1600 })
  })

  it('keeps smaller images unchanged', () => {
    expect(computeFullSize({ width: 1024, height: 768 })).toEqual({ width: 1024, height: 768 })
  })
})

describe('computeThumbSize', () => {
  it('caps the long edge at 400px', () => {
    expect(computeThumbSize({ width: 4032, height: 3024 })).toEqual({ width: 400, height: 300 })
    expect(computeThumbSize({ width: 3024, height: 4032 })).toEqual({ width: 300, height: 400 })
  })

  it('keeps smaller images unchanged', () => {
    expect(computeThumbSize({ width: 300, height: 200 })).toEqual({ width: 300, height: 200 })
  })
})

import { describe, expect, it } from 'vitest'
import { greatCircle, unwrap } from './arc'

describe('greatCircle', () => {
  it('starts and ends on the given points', () => {
    const line = greatCircle([2.35, 48.85], [139.69, 35.68])
    expect(line[0][0]).toBeCloseTo(2.35)
    expect(line[0][1]).toBeCloseTo(48.85)
    expect(line.at(-1)![0]).toBeCloseTo(139.69)
    expect(line.at(-1)![1]).toBeCloseTo(35.68)
  })

  it('bends toward the pole on a long east-west route', () => {
    const line = greatCircle([2.35, 48.85], [139.69, 35.68])
    expect(Math.max(...line.map((p) => p[1]))).toBeGreaterThan(60)
  })

  it('takes the short way across the antimeridian', () => {
    const line = greatCircle([170, -40], [-170, -40])
    for (let i = 1; i < line.length; i++) expect(Math.abs(line[i][0] - line[i - 1][0])).toBeLessThan(10)
    expect(line.at(-1)![0]).toBeCloseTo(190)
  })

  it('returns the two points when they are identical', () => {
    expect(greatCircle([5, 5], [5, 5])).toEqual([[5, 5], [5, 5]])
  })
})

describe('unwrap', () => {
  it('keeps consecutive longitudes within 180 degrees', () => {
    expect(unwrap([[179, 0], [-179, 0]])).toEqual([[179, 0], [181, 0]])
  })
})

import { describe, expect, it } from 'vitest'
import type { Place, Route } from '../db/types'
import { routesToGeoJSON } from './geojson'

const place = (id: string, lng: number, lat: number): Place => ({
  id, name: id, lng, lat, categoryId: 'c', summary: '', notes: '', activities: [], createdAt: 0, updatedAt: 0,
})
const places = new Map([['a', place('a', 0, 0)], ['b', place('b', 1, 1)]])
const route = (options: Route['options']): Route => ({ id: 'r', fromPlaceId: 'a', toPlaceId: 'b', options })

describe('routesToGeoJSON', () => {
  it('draws an arc for a route without options', () => {
    const { features } = routesToGeoJSON([route([])], places)
    expect(features.map((f) => f.properties?.road)).toEqual([false])
  })

  it('draws only the road line when every option is by road', () => {
    const geometry: [number, number][] = [[0, 0], [0.5, 0.6], [1, 1]]
    const { features } = routesToGeoJSON([route([{ id: 'o', mode: 'car', currency: 'EUR', geometry }])], places)
    expect(features.map((f) => f.properties?.road)).toEqual([true])
  })

  it('adds an arc next to the road line when a train option exists', () => {
    const geometry: [number, number][] = [[0, 0], [1, 1]]
    const options = [
      { id: 'o', mode: 'car' as const, currency: 'EUR', geometry },
      { id: 't', mode: 'train' as const, currency: 'EUR' },
    ]
    expect(routesToGeoJSON([route(options)], places).features).toHaveLength(2)
  })

  it('skips routes whose place was deleted', () => {
    const orphan = { ...route([]), toPlaceId: 'gone' }
    expect(routesToGeoJSON([orphan], places).features).toHaveLength(0)
  })
})

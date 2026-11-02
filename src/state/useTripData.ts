import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { Category, Place, Route } from '../db/types'

export interface TripData {
  places: Place[]
  categories: Category[]
  routes: Route[]
  categoryById: Map<string, Category>
  placeById: Map<string, Place>
}

const NO_PLACES: Place[] = []
const NO_CATEGORIES: Category[] = []
const NO_ROUTES: Route[] = []

export function useTripData(): TripData {
  const places = useLiveQuery(() => db.places.toArray(), []) ?? NO_PLACES
  const categories = useLiveQuery(() => db.categories.toArray(), []) ?? NO_CATEGORIES
  const routes = useLiveQuery(() => db.routes.toArray(), []) ?? NO_ROUTES
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const placeById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places])
  return useMemo(
    () => ({ places, categories, routes, categoryById, placeById }),
    [places, categories, routes, categoryById, placeById],
  )
}

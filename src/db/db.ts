import Dexie, { type EntityTable } from 'dexie'
import type { Category, Photo, Place, Route } from './types'

export class WeMappDB extends Dexie {
  categories!: EntityTable<Category, 'id'>
  places!: EntityTable<Place, 'id'>
  photos!: EntityTable<Photo, 'id'>
  routes!: EntityTable<Route, 'id'>

  constructor(name = 'wemapp') {
    super(name)
    this.version(1).stores({
      categories: 'id',
      places: 'id, categoryId',
      photos: 'id, placeId',
      routes: 'id, fromPlaceId, toPlaceId',
    })
  }
}

export const db = new WeMappDB()

export const newId = () => crypto.randomUUID()

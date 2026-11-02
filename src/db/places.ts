import { db, newId } from './db'
import type { Activity, Place } from './types'

interface NewPlace {
  name: string
  lng: number
  lat: number
  categoryId: string
}

export async function addPlace({ name, lng, lat, categoryId }: NewPlace) {
  const now = Date.now()
  const place: Place = {
    id: newId(), name, lng, lat, categoryId,
    summary: '', notes: '', activities: [], createdAt: now, updatedAt: now,
  }
  await db.places.add(place)
  return place
}

export const updatePlace = (id: string, changes: Partial<Omit<Place, 'id'>>) =>
  db.places.update(id, { ...changes, updatedAt: Date.now() })

export async function deletePlace(id: string) {
  await db.transaction('rw', db.places, db.photos, db.routes, async () => {
    await db.photos.where('placeId').equals(id).delete()
    await db.routes.where('fromPlaceId').equals(id).delete()
    await db.routes.where('toPlaceId').equals(id).delete()
    await db.places.delete(id)
  })
}

export const newActivity = (title: string): Activity => ({ id: newId(), title, done: false })

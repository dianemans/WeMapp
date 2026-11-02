import { db, newId } from './db'

export async function addPhotos(placeId: string, files: File[]) {
  const photos = files.map((blob) => ({ id: newId(), placeId, blob }))
  await db.photos.bulkAdd(photos)
  const place = await db.places.get(placeId)
  if (place && !place.coverPhotoId && photos[0]) {
    await db.places.update(placeId, { coverPhotoId: photos[0].id })
  }
}

export async function deletePhoto(id: string) {
  const photo = await db.photos.get(id)
  if (!photo) return
  await db.photos.delete(id)
  const place = await db.places.get(photo.placeId)
  if (place?.coverPhotoId !== id) return
  const next = await db.photos.where('placeId').equals(photo.placeId).first()
  await db.places.update(photo.placeId, { coverPhotoId: next?.id })
}

export const updatePhotoCaption = (id: string, caption: string) => db.photos.update(id, { caption })

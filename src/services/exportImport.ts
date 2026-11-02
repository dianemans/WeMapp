import { db as defaultDb, type WeMappDB } from '../db/db'
import type { Category, Photo, Place, Route } from '../db/types'

const FORMAT_VERSION = 1

interface SerializedPhoto extends Omit<Photo, 'blob'> {
  type: string
  data: string
}

export interface ExportFile {
  app: 'wemapp'
  version: number
  categories: Category[]
  places: Place[]
  routes: Route[]
  photos: SerializedPhoto[]
}

async function blobToBase64(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

function base64ToBlob(data: string, type: string) {
  const binary = atob(data)
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  return new Blob([bytes], { type })
}

const serializePhoto = async ({ blob, ...rest }: Photo): Promise<SerializedPhoto> => ({
  ...rest, type: blob.type, data: await blobToBase64(blob),
})

const deserializePhoto = ({ type, data, ...rest }: SerializedPhoto): Photo => ({
  ...rest, blob: base64ToBlob(data, type),
})

export async function exportData(database: WeMappDB = defaultDb): Promise<ExportFile> {
  const [categories, places, routes, photos] = await Promise.all([
    database.categories.toArray(), database.places.toArray(),
    database.routes.toArray(), database.photos.toArray(),
  ])
  return {
    app: 'wemapp', version: FORMAT_VERSION, categories, places, routes,
    photos: await Promise.all(photos.map(serializePhoto)),
  }
}

const isId = (v: unknown) => typeof v === 'string' && v.length > 0
const isCoord = (v: unknown, max: number) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max
const isColor = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v)
const isCurrency = (v: unknown) => typeof v === 'string' && /^[A-Z]{3}$/.test(v)

/** The file comes from disk and may be hand-edited: reject anything the UI and the map could not render. */
function assertShape(file: ExportFile) {
  const ok =
    [file.categories, file.places, file.routes, file.photos].every(Array.isArray) &&
    file.categories.every((c) => isId(c?.id) && typeof c.name === 'string' && isColor(c.color)) &&
    file.places.every((p) => isId(p?.id) && typeof p.name === 'string' && isId(p.categoryId)
      && isCoord(p.lng, 180) && isCoord(p.lat, 90) && Array.isArray(p.activities)) &&
    file.routes.every((r) => isId(r?.id) && isId(r.fromPlaceId) && isId(r.toPlaceId) && Array.isArray(r.options)
      && r.options.every((o) => isId(o?.id) && isCurrency(o.currency))) &&
    file.photos.every((p) => isId(p?.id) && isId(p.placeId) && /^image\//.test(p.type) && typeof p.data === 'string')
  if (!ok) throw new Error('Fichier WeMapp incomplet ou abîmé')
}

export function parseExport(text: string): ExportFile {
  const file = JSON.parse(text)
  if (file?.app !== 'wemapp') throw new Error("Ce fichier n'est pas un export WeMapp")
  if (file.version > FORMAT_VERSION) throw new Error('Export créé par une version plus récente de WeMapp')
  assertShape(file)
  return file
}

export async function importData(file: ExportFile, mode: 'merge' | 'replace', database: WeMappDB = defaultDb) {
  const tables = [database.categories, database.places, database.routes, database.photos]
  await database.transaction('rw', tables, async () => {
    if (mode === 'replace') await Promise.all(tables.map((t) => t.clear()))
    await database.categories.bulkPut(file.categories)
    await database.places.bulkPut(file.places)
    await database.routes.bulkPut(file.routes)
    await database.photos.bulkPut(file.photos.map(deserializePhoto))
  })
}

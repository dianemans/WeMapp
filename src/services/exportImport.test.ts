// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { WeMappDB } from '../db/db'
import { deleteCategory, seedCategories } from '../db/categories'
import { exportData, importData, parseExport } from './exportImport'

let db: WeMappDB

beforeEach(async () => {
  db = new WeMappDB(`test-${crypto.randomUUID()}`)
  await seedCategories(db)
})

afterEach(() => db.delete())

async function seedTrip(database: WeMappDB) {
  const [category] = await database.categories.toArray()
  const base = { categoryId: category.id, summary: '', notes: 'note', activities: [], createdAt: 1, updatedAt: 1 }
  await database.places.bulkAdd([
    { ...base, id: 'a', name: 'Lisbonne', lng: -9.14, lat: 38.72 },
    { ...base, id: 'b', name: 'Porto', lng: -8.61, lat: 41.15 },
  ])
  await database.routes.add({ id: 'r', fromPlaceId: 'a', toPlaceId: 'b', options: [{ id: 'o', mode: 'train', currency: 'EUR', price: 25 }] })
  const bytes = new Uint8Array(70000).map((_, i) => i % 251)
  await database.photos.add({ id: 'p', placeId: 'a', blob: new Blob([bytes], { type: 'image/jpeg' }), caption: 'vue' })
  return bytes
}

describe('export / import', () => {
  it('restores identical data, photo bytes included, after a replace', async () => {
    const bytes = await seedTrip(db)
    const text = JSON.stringify(await exportData(db))
    await db.places.clear()
    await db.photos.clear()
    await importData(parseExport(text), 'replace', db)
    expect((await db.places.toArray()).map((p) => p.name).sort()).toEqual(['Lisbonne', 'Porto'])
    expect((await db.routes.get('r'))?.options[0].price).toBe(25)
    const photo = await db.photos.get('p')
    expect(photo?.blob.type).toBe('image/jpeg')
    expect(new Uint8Array(await photo!.blob.arrayBuffer())).toEqual(bytes)
  })

  it('keeps existing places when merging', async () => {
    await seedTrip(db)
    const file = await exportData(db)
    file.places = file.places.filter((p) => p.id === 'a')
    await db.places.add({ ...(await db.places.get('b'))!, id: 'c', name: 'Faro' })
    await importData(file, 'merge', db)
    expect(await db.places.count()).toBe(3)
  })

  it('rejects files that are not WeMapp exports', () => {
    expect(() => parseExport('{"hello":1}')).toThrow(/WeMapp/)
  })
})

describe('deleteCategory', () => {
  it('moves places of the deleted type to the replacement', async () => {
    await seedTrip(db)
    const [first, second] = await db.categories.toArray()
    await deleteCategory(first.id, second.id, db)
    expect((await db.places.toArray()).every((p) => p.categoryId === second.id)).toBe(true)
    expect(await db.categories.get(first.id)).toBeUndefined()
  })

  it('seeds default types only once', async () => {
    const before = await db.categories.count()
    await Promise.all([seedCategories(db), seedCategories(db)])
    expect(await db.categories.count()).toBe(before)
  })
})

describe('parseExport validation', () => {
  it('rejects a place with missing coordinates', async () => {
    await seedTrip(db)
    const file = await exportData(db)
    delete (file.places[0] as Partial<typeof file.places[0]>).lng
    expect(() => parseExport(JSON.stringify(file))).toThrow(/abîmé/)
  })

  it('rejects an unknown currency code and a non-image photo', async () => {
    await seedTrip(db)
    const bad = await exportData(db)
    bad.routes[0].options[0].currency = 'euros'
    expect(() => parseExport(JSON.stringify(bad))).toThrow(/abîmé/)
    const html = await exportData(db)
    html.photos[0].type = 'text/html'
    expect(() => parseExport(JSON.stringify(html))).toThrow(/abîmé/)
  })

  it('accepts its own export', async () => {
    await seedTrip(db)
    expect(parseExport(JSON.stringify(await exportData(db))).places).toHaveLength(2)
  })
})

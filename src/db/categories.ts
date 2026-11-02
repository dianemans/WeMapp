import { db, newId, type WeMappDB } from './db'
import type { Category } from './types'

const DEFAULT_CATEGORIES: Omit<Category, 'id'>[] = [
  { name: 'Ville', color: '#e4572e' },
  { name: 'Village', color: '#f3a712' },
  { name: 'Parc national', color: '#29a35a' },
  { name: 'Plage', color: '#2e86de' },
  { name: 'Point de vue', color: '#9b5de5' },
]

/** Runs in a rw transaction so the double effect of React StrictMode cannot seed twice. */
export function seedCategories(database: WeMappDB = db) {
  return database.transaction('rw', database.categories, async () => {
    if ((await database.categories.count()) > 0) return
    await database.categories.bulkAdd(DEFAULT_CATEGORIES.map((c) => ({ ...c, id: newId() })))
  })
}

export async function addCategory(name: string, color: string) {
  const category = { id: newId(), name, color }
  await db.categories.add(category)
  return category
}

export const updateCategory = (id: string, changes: Partial<Omit<Category, 'id'>>) =>
  db.categories.update(id, changes)

/** Places of the deleted category are moved to `replacementId`, so none is left without a type. */
export async function deleteCategory(id: string, replacementId: string, database: WeMappDB = db) {
  if (id === replacementId) throw new Error('replacement must differ from deleted category')
  await database.transaction('rw', database.categories, database.places, async () => {
    await database.places.where('categoryId').equals(id).modify({ categoryId: replacementId })
    await database.categories.delete(id)
  })
}

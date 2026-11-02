import { useState } from 'react'
import { addCategory, deleteCategory, updateCategory } from '../db/categories'
import type { Category } from '../db/types'
import type { TripData } from '../state/useTripData'
import { DraftInput } from './fields'

const PALETTE = ['#e4572e', '#f3a712', '#29a35a', '#2e86de', '#9b5de5', '#f15bb5', '#00a6a6', '#6c4f3d']

function CategoryRow({ category, count, others }: { category: Category; count: number; others: Category[] }) {
  const remove = async () => {
    const target = others[0]
    if (!target) return
    const moved = count ? ` Ses ${count} lieu(x) passeront en « ${target.name} ».` : ''
    if (confirm(`Supprimer le type « ${category.name} » ?${moved}`)) await deleteCategory(category.id, target.id)
  }
  return (
    <li className="category-row">
      <input type="color" value={category.color} aria-label={`Couleur de ${category.name}`}
        onChange={(e) => updateCategory(category.id, { color: e.target.value })} />
      <DraftInput value={category.name} aria-label="Nom du type"
        onSave={(name) => name.trim() && updateCategory(category.id, { name: name.trim() })} />
      <span className="muted num">{count}</span>
      <button className="icon" onClick={remove} disabled={!others.length} aria-label={`Supprimer ${category.name}`}>×</button>
    </li>
  )
}

function AddCategory({ index }: { index: number }) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(PALETTE[index % PALETTE.length])
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    await addCategory(name.trim(), color)
    setName('')
    setColor(PALETTE[(index + 1) % PALETTE.length])
  }
  return (
    <form className="add-row" onSubmit={submit}>
      <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Couleur" />
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nouveau type (Lac, Temple…)" />
      <button className="primary" type="submit">Ajouter</button>
    </form>
  )
}

export function CategoryManager({ data, onClose }: { data: TripData; onClose: () => void }) {
  const countOf = (id: string) => data.places.filter((p) => p.categoryId === id).length
  return (
    <aside className="side-panel" aria-label="Types de lieux">
      <header className="panel-header">
        <h3>Types de lieux</h3>
        <button className="icon" onClick={onClose} aria-label="Fermer">×</button>
      </header>
      <p className="muted">La couleur d'un type colore ses points sur la carte.</p>
      <ul className="category-list">
        {data.categories.map((c) => (
          <CategoryRow key={c.id} category={c} count={countOf(c.id)} others={data.categories.filter((o) => o.id !== c.id)} />
        ))}
      </ul>
      <AddCategory index={data.categories.length} />
    </aside>
  )
}

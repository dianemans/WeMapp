import { useState } from 'react'
import type { Activity, Place } from '../db/types'
import { newActivity, updatePlace } from '../db/places'
import { DraftInput } from './fields'
import { parseNumber } from './format'

function ActivityRow({ activity, onChange, onDelete }: {
  activity: Activity
  onChange: (changes: Partial<Activity>) => void
  onDelete: () => void
}) {
  return (
    <li className={`activity ${activity.done ? 'done' : ''}`}>
      <input type="checkbox" checked={activity.done} aria-label="Fait"
        onChange={(e) => onChange({ done: e.target.checked })} />
      <DraftInput className="activity-title" value={activity.title} aria-label="Activité"
        onSave={(title) => onChange({ title })} />
      <DraftInput className="activity-meta" value={activity.duration ?? ''} placeholder="Durée"
        aria-label="Durée" onSave={(duration) => onChange({ duration: duration || undefined })} />
      <DraftInput className="activity-meta num" value={activity.price?.toString() ?? ''} placeholder="Prix €"
        inputMode="decimal" aria-label="Prix" onSave={(p) => onChange({ price: parseNumber(p) })} />
      <button className="icon" onClick={onDelete} aria-label={`Supprimer ${activity.title}`}>×</button>
    </li>
  )
}

function AddActivity({ onAdd }: { onAdd: (title: string) => void }) {
  const [title, setTitle] = useState('')
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onAdd(title.trim())
    setTitle('')
  }
  return (
    <form className="add-row" onSubmit={submit}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nouvelle activité (randonnée, musée, restaurant…)" />
      <button className="primary" type="submit">Ajouter</button>
    </form>
  )
}

export function ActivityList({ place }: { place: Place }) {
  const save = (activities: Activity[]) => updatePlace(place.id, { activities })
  const change = (id: string, changes: Partial<Activity>) =>
    save(place.activities.map((a) => (a.id === id ? { ...a, ...changes } : a)))
  return (
    <section className="section">
      <h2>Activités <span className="count">{place.activities.length}</span></h2>
      <ul className="activity-list">
        {place.activities.map((a) => (
          <ActivityRow key={a.id} activity={a} onChange={(c) => change(a.id, c)}
            onDelete={() => save(place.activities.filter((x) => x.id !== a.id))} />
        ))}
      </ul>
      <AddActivity onAdd={(title) => save([...place.activities, newActivity(title)])} />
    </section>
  )
}

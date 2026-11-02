import type { Category, Place } from '../db/types'
import { useUI } from '../state/store'
import { excerpt } from './format'
import { usePhotoUrl } from './usePhotoUrl'

const PREVIEW_ACTIVITIES = 3

function CardCover({ place, color, onOpen }: { place: Place; color: string; onOpen: () => void }) {
  const url = usePhotoUrl(place.coverPhotoId)
  return (
    <button className="card-cover-btn" onClick={onOpen} aria-label={`Ouvrir ${place.name}`}>
      {url ? <img className="card-cover" src={url} alt="" />
        : <span className="card-cover card-cover--empty" style={{ background: color }}>Ajouter des photos</span>}
    </button>
  )
}

function ActivityPreview({ place }: { place: Place }) {
  const shown = place.activities.slice(0, PREVIEW_ACTIVITIES)
  const rest = place.activities.length - shown.length
  if (!shown.length) return <p className="muted">Aucune activité pour l'instant</p>
  return (
    <ul className="card-activities">
      {shown.map((a) => <li key={a.id} className={a.done ? 'done' : ''}>{a.title}</li>)}
      {rest > 0 && <li className="muted">+ {rest} autre{rest > 1 ? 's' : ''}</li>}
    </ul>
  )
}

export function PlaceCard({ place, category }: { place: Place; category?: Category }) {
  const { expandPlace, setRoutePick } = useUI()
  const color = category?.color ?? '#888'
  const open = () => expandPlace(place.id)
  return (
    <article className="place-card">
      <CardCover place={place} color={color} onOpen={open} />
      <div className="card-body">
        <span className="chip" style={{ '--chip': color } as React.CSSProperties}>{category?.name ?? 'Sans type'}</span>
        <h3><button className="card-title" onClick={open}>{place.name}</button></h3>
        <ActivityPreview place={place} />
        {(place.summary || place.notes) && <p className="card-notes">{excerpt(place.summary || place.notes, 90)}</p>}
      </div>
      <footer className="card-actions">
        <button className="ghost" onClick={() => setRoutePick({ fromId: place.id })}>Trajet depuis ici</button>
        <button className="primary" onClick={open}>Ouvrir et écrire</button>
      </footer>
    </article>
  )
}

import { useEffect } from 'react'
import { deletePlace, updatePlace } from '../db/places'
import type { Place } from '../db/types'
import { useUI } from '../state/store'
import type { TripData } from '../state/useTripData'
import { ActivityList } from './ActivityList'
import { DraftInput, DraftTextarea } from './fields'
import { PhotoGallery } from './PhotoGallery'
import { PlaceRoutes } from './PlaceRoutes'
import { usePhotoUrl } from './usePhotoUrl'

function PlaceHeader({ place, data, onClose }: { place: Place; data: TripData; onClose: () => void }) {
  const cover = usePhotoUrl(place.coverPhotoId)
  const color = data.categoryById.get(place.categoryId)?.color ?? '#888'
  const remove = async () => {
    if (!confirm(`Supprimer « ${place.name} » avec ses photos et trajets ?`)) return
    onClose()
    await deletePlace(place.id)
  }
  return (
    <header className="full-header" style={{ '--accent': color, backgroundImage: cover ? `url(${cover})` : undefined } as React.CSSProperties}>
      <div className="full-header-bar">
        <button className="icon on-dark" onClick={onClose} aria-label="Fermer">←</button>
        <button className="ghost on-dark" onClick={remove}>Supprimer le lieu</button>
      </div>
      <div className="full-header-title">
        <select value={place.categoryId} aria-label="Type" onChange={(e) => updatePlace(place.id, { categoryId: e.target.value })}>
          {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <DraftInput className="title-input" value={place.name} aria-label="Nom du lieu"
          onSave={(name) => updatePlace(place.id, { name: name || 'Sans nom' })} />
      </div>
    </header>
  )
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
}

export function PlaceFullView({ data }: { data: TripData }) {
  const id = useUI((s) => s.expandedPlaceId)
  const expandPlace = useUI((s) => s.expandPlace)
  const close = () => expandPlace(null)
  useEscape(close)
  const place = id ? data.placeById.get(id) : undefined
  if (!place) return null
  return (
    <div className="full-view" role="dialog" aria-label={place.name}>
      <PlaceHeader place={place} data={data} onClose={close} />
      <div className="full-content">
        <section className="section">
          <h2><label htmlFor="place-summary">Résumé</label></h2>
          <DraftTextarea id="place-summary" className="summary" rows={2} value={place.summary}
            autoFocus={!place.summary} placeholder="En une phrase : pourquoi ce lieu ?"
            onSave={(summary) => updatePlace(place.id, { summary })} />
        </section>
        <PhotoGallery place={place} />
        <ActivityList place={place} />
        <section className="section">
          <h2><label htmlFor="place-notes">Notes</label></h2>
          <DraftTextarea id="place-notes" className="notes" rows={8} value={place.notes}
            placeholder="Horaires, bons plans, liens, saison idéale…" onSave={(notes) => updatePlace(place.id, { notes })} />
        </section>
        <PlaceRoutes place={place} data={data} />
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { addPhotos, deletePhoto, updatePhotoCaption } from '../db/photos'
import { updatePlace } from '../db/places'
import type { Photo, Place } from '../db/types'
import { DraftInput } from './fields'
import { useBlobUrl } from './usePhotoUrl'

const imagesOf = (files: FileList | null) => Array.from(files ?? []).filter((f) => f.type.startsWith('image/'))

function PhotoTile({ photo, isCover, place, onOpen }: { photo: Photo; isCover: boolean; place: Place; onOpen: (url: string) => void }) {
  const url = useBlobUrl(photo.blob)
  return (
    <figure className={`photo ${isCover ? 'is-cover' : ''}`}>
      <button className="photo-open" onClick={() => url && onOpen(url)} aria-label="Agrandir la photo">
        {url && <img src={url} alt={photo.caption ?? ''} />}
      </button>
      <div className="photo-tools">
        <button className="chip-btn" disabled={isCover} onClick={() => updatePlace(place.id, { coverPhotoId: photo.id })}>
          {isCover ? 'Couverture' : 'Mettre en couverture'}
        </button>
        <button className="icon" onClick={() => deletePhoto(photo.id)} aria-label="Supprimer la photo">×</button>
      </div>
      <DraftInput value={photo.caption ?? ''} placeholder="Légende" aria-label="Légende"
        onSave={(c) => updatePhotoCaption(photo.id, c)} />
    </figure>
  )
}

/** Only claims the paste when it carries images, so pasting text into a field still works. */
function usePastePhotos(placeId: string) {
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const images = imagesOf(e.clipboardData?.files ?? null)
      if (!images.length) return
      e.preventDefault()
      addPhotos(placeId, images)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [placeId])
}

function DropZone({ placeId }: { placeId: string }) {
  const [over, setOver] = useState(false)
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setOver(false)
    addPhotos(placeId, imagesOf(e.dataTransfer.files))
  }
  return (
    <label className={`dropzone ${over ? 'over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)} onDrop={onDrop}>
      <input type="file" accept="image/*" multiple hidden onChange={(e) => addPhotos(placeId, imagesOf(e.target.files))} />
      Glisse des photos ici, colle-les (⌘V) ou <u>choisis des fichiers</u>
    </label>
  )
}

export function PhotoGallery({ place }: { place: Place }) {
  const photos = useLiveQuery(() => db.photos.where('placeId').equals(place.id).toArray(), [place.id]) ?? []
  const [zoomed, setZoomed] = useState<string>()
  usePastePhotos(place.id)
  return (
    <section className="section">
      <h2>Photos <span className="count">{photos.length}</span></h2>
      <div className="photo-grid">
        {photos.map((p) => (
          <PhotoTile key={p.id} photo={p} place={place} isCover={p.id === place.coverPhotoId} onOpen={setZoomed} />
        ))}
      </div>
      <DropZone placeId={place.id} />
      {zoomed && (
        <button className="lightbox" onClick={() => setZoomed(undefined)} aria-label="Fermer">
          <img src={zoomed} alt="" />
        </button>
      )}
    </section>
  )
}

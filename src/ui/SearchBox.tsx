import { useState } from 'react'
import { addPlace } from '../db/places'
import { searchPlaces, type SearchResult } from '../services/nominatim'
import { useUI } from '../state/store'

const PLACE_ZOOM = 10

async function addFromResult(result: SearchResult, categoryId: string) {
  const place = await addPlace({ name: result.name, lng: result.lng, lat: result.lat, categoryId })
  const { flyTo, expandPlace } = useUI.getState()
  flyTo({ lng: result.lng, lat: result.lat, zoom: PLACE_ZOOM })
  expandPlace(place.id)
}

function ResultList({ results, onAdd, onView }: {
  results: SearchResult[]
  onAdd: (r: SearchResult) => void
  onView: (r: SearchResult) => void
}) {
  return (
    <ul className="search-results">
      {results.map((r) => (
        <li key={r.id}>
          <button className="result-main" onClick={() => onView(r)}>
            <strong>{r.name}</strong><span className="muted">{r.label}</span>
          </button>
          <button className="primary small" onClick={() => onAdd(r)}>+ Ajouter</button>
        </li>
      ))}
    </ul>
  )
}

/** Searches on submit only: Nominatim's usage policy forbids search-as-you-type. */
export function SearchBox({ defaultCategoryId }: { defaultCategoryId?: string }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    setError(null)
    try { setResults(await searchPlaces(query.trim())) } catch { setError('Recherche indisponible, réessaie plus tard') }
  }
  const close = () => setResults(null)
  return (
    <div className="search">
      <form onSubmit={submit}>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Chercher une ville, un parc, un village…" aria-label="Rechercher un lieu" />
      </form>
      {error && <p className="error search-error">{error}</p>}
      {results && (results.length ? (
        <ResultList results={results}
          onView={(r) => { useUI.getState().flyTo({ lng: r.lng, lat: r.lat, zoom: PLACE_ZOOM }); close() }}
          onAdd={(r) => { if (defaultCategoryId) addFromResult(r, defaultCategoryId); close() }} />
      ) : <p className="search-results muted empty">Aucun résultat</p>)}
    </div>
  )
}

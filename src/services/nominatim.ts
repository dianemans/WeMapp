const BASE = 'https://nominatim.openstreetmap.org'

export interface SearchResult {
  id: string
  name: string
  label: string
  lng: number
  lat: number
}

interface NominatimItem {
  place_id: number
  name?: string
  display_name: string
  lon: string
  lat: string
}

const toResult = (item: NominatimItem): SearchResult => ({
  id: String(item.place_id),
  name: item.name || item.display_name.split(',')[0],
  label: item.display_name,
  lng: Number(item.lon),
  lat: Number(item.lat),
})

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const params = new URLSearchParams({ q: query, format: 'jsonv2', limit: '6', 'accept-language': 'fr' })
  const res = await fetch(`${BASE}/search?${params}`, { signal })
  if (!res.ok) throw new Error(`Nominatim ${res.status}`)
  return (await res.json()).map(toResult)
}

export async function reverseGeocode(lng: number, lat: number): Promise<string | undefined> {
  const params = new URLSearchParams({
    lon: String(lng), lat: String(lat), format: 'jsonv2', zoom: '14', 'accept-language': 'fr',
  })
  try {
    const res = await fetch(`${BASE}/reverse?${params}`)
    if (!res.ok) return undefined
    const item = await res.json()
    return item.name || item.display_name?.split(',')[0]
  } catch {
    return undefined
  }
}

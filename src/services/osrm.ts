import type { LngLat, TransportMode } from '../db/types'

/** routing.openstreetmap.de runs one OSRM instance per profile; the public project-osrm demo is car-only. */
const PROFILE_URL: Partial<Record<TransportMode, string>> = {
  car: 'https://routing.openstreetmap.de/routed-car',
  bike: 'https://routing.openstreetmap.de/routed-bike',
  walk: 'https://routing.openstreetmap.de/routed-foot',
}

export const isRoadMode = (mode: TransportMode) => mode in PROFILE_URL

export interface RoadRoute {
  geometry: LngLat[]
  durationMin: number
  distanceKm: number
}

export async function fetchRoadRoute(mode: TransportMode, from: LngLat, to: LngLat): Promise<RoadRoute> {
  const base = PROFILE_URL[mode]
  if (!base) throw new Error(`no road profile for ${mode}`)
  const coords = `${from.join(',')};${to.join(',')}`
  const res = await fetch(`${base}/route/v1/driving/${coords}?overview=full&geometries=geojson`)
  if (!res.ok) throw new Error(`OSRM ${res.status}`)
  const body = await res.json()
  const route = body.routes?.[0]
  if (!route) throw new Error('Aucun itinéraire routier trouvé')
  return {
    geometry: route.geometry.coordinates,
    durationMin: Math.round(route.duration / 60),
    distanceKm: Math.round(route.distance / 100) / 10,
  }
}

export type LngLat = [number, number]

export interface Category {
  id: string
  name: string
  color: string
}

export interface Activity {
  id: string
  title: string
  done: boolean
  duration?: string
  price?: number
  notes?: string
}

export interface Place {
  id: string
  name: string
  categoryId: string
  lng: number
  lat: number
  summary: string
  notes: string
  activities: Activity[]
  coverPhotoId?: string
  createdAt: number
  updatedAt: number
}

export interface Photo {
  id: string
  placeId: string
  blob: Blob
  caption?: string
}

export const TRANSPORT_MODES = ['car', 'bike', 'walk', 'train', 'bus', 'plane', 'ferry', 'other'] as const
export type TransportMode = (typeof TRANSPORT_MODES)[number]

export interface RouteOption {
  id: string
  mode: TransportMode
  durationMin?: number
  price?: number
  currency: string
  notes?: string
  distanceKm?: number
  geometry?: LngLat[]
}

export interface Route {
  id: string
  fromPlaceId: string
  toPlaceId: string
  options: RouteOption[]
}

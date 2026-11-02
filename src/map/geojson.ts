import type { FeatureCollection, LineString, Point } from 'geojson'
import type { Category, LngLat, Place, Route } from '../db/types'
import { isRoadMode } from '../services/osrm'
import { greatCircle } from '../services/arc'
import { MODE_INFO, NO_OPTION_COLOR } from './transport'

const FALLBACK_COLOR = '#555'

export function placesToGeoJSON(places: Place[], categoryById: Map<string, Category>): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: places.map((p) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
      properties: { id: p.id, name: p.name, color: categoryById.get(p.categoryId)?.color ?? FALLBACK_COLOR },
    })),
  }
}

type RouteFeature = GeoJSON.Feature<LineString, { routeId: string; color: string; road: boolean }>

function roadFeatures(route: Route): RouteFeature[] {
  return route.options
    .filter((o) => isRoadMode(o.mode) && o.geometry && o.geometry.length > 1)
    .map((o) => ({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: o.geometry! },
      properties: { routeId: route.id, color: MODE_INFO[o.mode].color, road: true },
    }))
}

/** One dashed arc stands for every non-road option, or for a route that has no option yet. */
function arcFeature(route: Route, from: LngLat, to: LngLat, hasRoad: boolean): RouteFeature | null {
  const other = route.options.find((o) => !isRoadMode(o.mode))
  if (!other && hasRoad) return null
  return {
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: greatCircle(from, to) },
    properties: { routeId: route.id, color: other ? MODE_INFO[other.mode].color : NO_OPTION_COLOR, road: false },
  }
}

export function routesToGeoJSON(routes: Route[], placeById: Map<string, Place>): FeatureCollection<LineString> {
  const features: RouteFeature[] = []
  for (const route of routes) {
    const from = placeById.get(route.fromPlaceId)
    const to = placeById.get(route.toPlaceId)
    if (!from || !to) continue
    const road = roadFeatures(route)
    const arc = arcFeature(route, [from.lng, from.lat], [to.lng, to.lat], road.length > 0)
    features.push(...road, ...(arc ? [arc] : []))
  }
  return { type: 'FeatureCollection', features }
}

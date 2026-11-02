import type { GeoJSONSource, LineLayerSpecification, Map as MapLibreMap } from 'maplibre-gl'
import type { FeatureCollection } from 'geojson'
import { LABEL_FONT } from './basemaps'

export const PLACES = 'places'
export const ROUTES = 'routes'
export const PLACE_POINT = 'place-point'
export const PLACE_CLUSTER = 'place-cluster'
export const ROUTE_HIT = 'route-hit'

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }

function addRouteLayers(map: MapLibreMap) {
  map.addSource(ROUTES, { type: 'geojson', data: EMPTY })
  const paint: LineLayerSpecification['paint'] = { 'line-color': ['get', 'color'], 'line-width': 4, 'line-opacity': 0.9 }
  map.addLayer({ id: 'route-casing', type: 'line', source: ROUTES,
    paint: { 'line-color': '#fff', 'line-width': 7, 'line-opacity': 0.7 },
    layout: { 'line-cap': 'round', 'line-join': 'round' } })
  map.addLayer({ id: 'route-road', type: 'line', source: ROUTES, filter: ['==', ['get', 'road'], true],
    paint, layout: { 'line-cap': 'round', 'line-join': 'round' } })
  map.addLayer({ id: 'route-arc', type: 'line', source: ROUTES, filter: ['==', ['get', 'road'], false],
    paint: { ...paint, 'line-dasharray': [2, 1.5] } })
  map.addLayer({ id: ROUTE_HIT, type: 'line', source: ROUTES,
    paint: { 'line-color': '#000', 'line-width': 16, 'line-opacity': 0 } })
}

function addClusterLayers(map: MapLibreMap) {
  map.addLayer({ id: PLACE_CLUSTER, type: 'circle', source: PLACES, filter: ['has', 'point_count'],
    paint: { 'circle-color': '#1d3557', 'circle-opacity': 0.85, 'circle-stroke-color': '#fff',
      'circle-stroke-width': 2, 'circle-radius': ['step', ['get', 'point_count'], 16, 10, 22, 50, 28] } })
  map.addLayer({ id: 'place-cluster-count', type: 'symbol', source: PLACES, filter: ['has', 'point_count'],
    layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': LABEL_FONT, 'text-size': 13 },
    paint: { 'text-color': '#fff' } })
}

function addPlaceLayers(map: MapLibreMap) {
  map.addSource(PLACES, { type: 'geojson', data: EMPTY, cluster: true, clusterRadius: 40, clusterMaxZoom: 8 })
  addClusterLayers(map)
  map.addLayer({ id: PLACE_POINT, type: 'circle', source: PLACES, filter: ['!', ['has', 'point_count']],
    paint: { 'circle-color': ['get', 'color'], 'circle-radius': 9,
      'circle-stroke-color': '#fff', 'circle-stroke-width': 2.5 } })
  map.addLayer({ id: 'place-label', type: 'symbol', source: PLACES, minzoom: 5,
    filter: ['!', ['has', 'point_count']],
    layout: { 'text-field': ['get', 'name'], 'text-font': LABEL_FONT, 'text-size': 13,
      'text-offset': [0, 1.3], 'text-anchor': 'top', 'text-optional': true },
    paint: { 'text-color': '#1b1b1b', 'text-halo-color': '#fff', 'text-halo-width': 1.6 } })
}

export function addAppLayers(map: MapLibreMap) {
  if (map.getSource(PLACES)) return
  addRouteLayers(map)
  addPlaceLayers(map)
}

export function setLayerData(map: MapLibreMap, sourceId: string, data: FeatureCollection) {
  ;(map.getSource(sourceId) as GeoJSONSource | undefined)?.setData(data)
}

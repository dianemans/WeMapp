import type { GeoJSONSource, MapLayerMouseEvent, MapMouseEvent, Map as MapLibreMap } from 'maplibre-gl'
import { addRoute } from '../db/routes'
import { useUI } from '../state/store'
import { PLACE_CLUSTER, PLACE_POINT, PLACES, ROUTE_HIT } from './layers'

const INTERACTIVE = [PLACE_POINT, PLACE_CLUSTER, ROUTE_HIT]

async function pickPlace(id: string) {
  const { routePick, setRoutePick, select, editRoute } = useUI.getState()
  if (!routePick) return select({ kind: 'place', id })
  if (!routePick.fromId) return setRoutePick({ fromId: id })
  if (routePick.fromId === id) return
  const route = await addRoute(routePick.fromId, id)
  setRoutePick(null)
  editRoute(route.id)
}

async function expandCluster(map: MapLibreMap, clusterId: number, center: [number, number]) {
  const source = map.getSource(PLACES) as GeoJSONSource
  const zoom = await source.getClusterExpansionZoom(clusterId)
  map.easeTo({ center, zoom })
}

function handleClick(map: MapLibreMap, e: MapMouseEvent) {
  const [hit] = map.queryRenderedFeatures(e.point, { layers: INTERACTIVE })
  const ui = useUI.getState()
  ui.setContextMenu(null)
  if (!hit) return ui.routePick ? undefined : ui.select(null)
  const props = hit.properties
  if (hit.layer.id === PLACE_POINT) return void pickPlace(props.id)
  if (hit.layer.id === PLACE_CLUSTER) {
    const center = (hit.geometry as GeoJSON.Point).coordinates as [number, number]
    return void expandCluster(map, props.cluster_id, center)
  }
  if (!ui.routePick) ui.select({ kind: 'route', id: props.routeId, lng: e.lngLat.lng, lat: e.lngLat.lat })
}

function handleContextMenu(e: MapMouseEvent) {
  e.preventDefault()
  const { lng, lat } = e.lngLat
  useUI.getState().setContextMenu({ lng, lat, x: e.point.x, y: e.point.y })
}

/** preventDefault stops MapLibre's double-click zoom, so the gesture only opens the place. */
function handleDoubleClick(e: MapLayerMouseEvent) {
  const id = e.features?.[0]?.properties.id
  if (!id || useUI.getState().routePick) return
  e.preventDefault()
  useUI.getState().expandPlace(id)
}

export function bindMapEvents(map: MapLibreMap) {
  const pointer = () => { map.getCanvas().style.cursor = 'pointer' }
  const reset = () => { map.getCanvas().style.cursor = '' }
  const onClick = (e: MapMouseEvent) => handleClick(map, e)
  map.on('click', onClick)
  map.on('dblclick', PLACE_POINT, handleDoubleClick)
  map.on('contextmenu', handleContextMenu)
  for (const layer of INTERACTIVE) {
    map.on('mouseenter', layer, pointer)
    map.on('mouseleave', layer, reset)
  }
  return () => {
    map.off('click', onClick)
    map.off('contextmenu', handleContextMenu)
    map.off('dblclick', PLACE_POINT, handleDoubleClick)
    for (const layer of INTERACTIVE) {
      map.off('mouseenter', layer, pointer)
      map.off('mouseleave', layer, reset)
    }
  }
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { Map as MapLibreMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useUI, type Basemap } from '../state/store'
import type { TripData } from '../state/useTripData'
import { BASEMAP_STYLE } from './basemaps'
import { bindMapEvents } from './events'
import { placesToGeoJSON, routesToGeoJSON } from './geojson'
import { addAppLayers, PLACES, ROUTES, setLayerData } from './layers'

const INITIAL_VIEW = { center: [10, 25] as [number, number], zoom: 1.6 }

function useMapInstance(container: React.RefObject<HTMLDivElement | null>) {
  const [map, setMap] = useState<MapLibreMap | null>(null)
  useEffect(() => {
    const instance = new maplibregl.Map({
      container: container.current!, style: BASEMAP_STYLE[useUI.getState().basemap], ...INITIAL_VIEW,
    })
    instance.addControl(new maplibregl.NavigationControl(), 'bottom-right')
    instance.addControl(new maplibregl.ScaleControl(), 'bottom-left')
    const unbind = bindMapEvents(instance)
    // The map is an external resource created and destroyed with this effect; state exposes it to children.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMap(instance)
    return () => { unbind(); instance.remove() }
  }, [container])
  return map
}

/** Counts style loads: app layers vanish on every setStyle and must be re-added before data is pushed. */
function useStyleVersion(map: MapLibreMap | null, basemap: Basemap) {
  const [version, setVersion] = useState(0)
  const applied = useRef<Basemap>(basemap)
  useEffect(() => {
    if (!map) return
    const onLoad = () => { addAppLayers(map); setVersion((v) => v + 1) }
    map.on('style.load', onLoad)
    if (map.isStyleLoaded()) onLoad()
    return () => { map.off('style.load', onLoad) }
  }, [map])
  useEffect(() => {
    if (!map || applied.current === basemap) return
    applied.current = basemap
    map.setStyle(BASEMAP_STYLE[basemap], { diff: false })
  }, [map, basemap])
  return version
}

function useLayerData(map: MapLibreMap | null, styleVersion: number, data: TripData) {
  const { places, routes, categoryById, placeById } = data
  useEffect(() => {
    if (map && styleVersion) setLayerData(map, PLACES, placesToGeoJSON(places, categoryById))
  }, [map, styleVersion, places, categoryById])
  useEffect(() => {
    if (map && styleVersion) setLayerData(map, ROUTES, routesToGeoJSON(routes, placeById))
  }, [map, styleVersion, routes, placeById])
}

function useFlyTo(map: MapLibreMap | null) {
  const target = useUI((s) => s.flyTarget)
  useEffect(() => {
    if (!map || !target) return
    map.flyTo({ center: [target.lng, target.lat], zoom: target.zoom ?? Math.max(map.getZoom(), 9) })
    useUI.getState().flyTo(null)
  }, [map, target])
}

export function MapView({ data, children }: { data: TripData; children: (map: MapLibreMap) => ReactNode }) {
  const container = useRef<HTMLDivElement>(null)
  const map = useMapInstance(container)
  const styleVersion = useStyleVersion(map, useUI((s) => s.basemap))
  useLayerData(map, styleVersion, data)
  useFlyTo(map)
  return (
    <>
      <div ref={container} className="map" />
      {map && children(map)}
    </>
  )
}

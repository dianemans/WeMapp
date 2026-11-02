import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import * as maplibregl from 'maplibre-gl'
import type { Map as MapLibreMap } from 'maplibre-gl'

const TOP_BAR_CLEARANCE = 72

function keepBelowTopBar(map: MapLibreMap, element: HTMLElement) {
  const overflow = TOP_BAR_CLEARANCE - (element.getBoundingClientRect().top - map.getContainer().getBoundingClientRect().top)
  if (overflow > 0) map.panBy([0, -overflow])
}

interface Props {
  map: MapLibreMap
  lng: number
  lat: number
  onClose: () => void
  children: ReactNode
}

/**
 * The popup is created in the effect, not in a state initializer: StrictMode runs initializers twice,
 * and the second popup's setDOMContent would steal the node from the one React keeps, leaving it empty.
 */
export function MapPopup({ map, lng, lat, onClose, children }: Props) {
  const [node] = useState(() => document.createElement('div'))
  useEffect(() => {
    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, maxWidth: 'none', offset: 16 })
      .setDOMContent(node)
      .setLngLat([lng, lat])
      .addTo(map)
    const frame = requestAnimationFrame(() => keepBelowTopBar(map, popup.getElement()))
    return () => { cancelAnimationFrame(frame); popup.remove() }
  }, [node, map, lng, lat])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return createPortal(children, node)
}

import type { Map as MapLibreMap } from 'maplibre-gl'
import { useUI } from '../state/store'
import type { TripData } from '../state/useTripData'
import { MapPopup } from './MapPopup'
import { PlaceCard } from './PlaceCard'
import { RouteCard } from './RouteCard'

export function SelectionPopup({ map, data }: { map: MapLibreMap; data: TripData }) {
  const selection = useUI((s) => s.selection)
  const select = useUI((s) => s.select)
  const close = () => select(null)
  if (selection?.kind === 'place') {
    const place = data.placeById.get(selection.id)
    if (!place) return null
    return (
      <MapPopup map={map} lng={place.lng} lat={place.lat} onClose={close}>
        <PlaceCard place={place} category={data.categoryById.get(place.categoryId)} />
      </MapPopup>
    )
  }
  if (selection?.kind === 'route') {
    const route = data.routes.find((r) => r.id === selection.id)
    if (!route) return null
    return (
      <MapPopup map={map} lng={selection.lng} lat={selection.lat} onClose={close}>
        <RouteCard route={route} from={data.placeById.get(route.fromPlaceId)} to={data.placeById.get(route.toPlaceId)} />
      </MapPopup>
    )
  }
  return null
}

import type { Place } from '../db/types'
import { useUI } from '../state/store'
import type { TripData } from '../state/useTripData'
import { OptionSummary } from './RouteCard'

export function PlaceRoutes({ place, data }: { place: Place; data: TripData }) {
  const { editRoute, setRoutePick, expandPlace } = useUI()
  const routes = data.routes.filter((r) => r.fromPlaceId === place.id || r.toPlaceId === place.id)
  const startRoute = () => { expandPlace(null); setRoutePick({ fromId: place.id }) }
  return (
    <section className="section">
      <h2>Trajets <span className="count">{routes.length}</span></h2>
      <ul className="route-list">
        {routes.map((r) => {
          const other = data.placeById.get(r.fromPlaceId === place.id ? r.toPlaceId : r.fromPlaceId)
          return (
            <li key={r.id}>
              <button className="route-link" onClick={() => editRoute(r.id)}>
                <strong>{r.fromPlaceId === place.id ? '→' : '←'} {other?.name ?? '?'}</strong>
                <OptionSummary route={r} />
              </button>
            </li>
          )
        })}
      </ul>
      <button className="ghost" onClick={startRoute}>+ Tracer un trajet depuis ce lieu</button>
    </section>
  )
}

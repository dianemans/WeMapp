import { useUI } from '../state/store'
import type { TripData } from '../state/useTripData'

export function RoutePickBanner({ data }: { data: TripData }) {
  const routePick = useUI((s) => s.routePick)
  const setRoutePick = useUI((s) => s.setRoutePick)
  if (!routePick) return null
  const from = routePick.fromId ? data.placeById.get(routePick.fromId) : undefined
  return (
    <div className="banner" role="status">
      {from ? <>Départ : <strong>{from.name}</strong>. Clique maintenant sur le lieu d'arrivée.</>
        : <>Clique sur le lieu de départ.</>}
      <button className="link" onClick={() => setRoutePick(null)}>Annuler</button>
    </div>
  )
}

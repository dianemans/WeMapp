import { addRouteOption, deleteRoute, deleteRouteOption, newRouteOption, updateRouteOption } from '../db/routes'
import { TRANSPORT_MODES, type Place, type Route, type RouteOption, type TransportMode } from '../db/types'
import { MODE_INFO } from '../map/transport'
import { isRoadMode } from '../services/osrm'
import { useUI } from '../state/store'
import type { TripData } from '../state/useTripData'
import { DraftInput } from './fields'
import { parseNumber } from './format'
import { RouteTitle } from './RouteCard'
import { useRoadGeometry } from './useRoadGeometry'

const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CAD', 'AUD', 'NZD', 'THB', 'MXN', 'BRL', 'ZAR']

function DurationFields({ minutes, onSave }: { minutes?: number; onSave: (m?: number) => void }) {
  const h = minutes == null ? '' : String(Math.floor(minutes / 60))
  const m = minutes == null ? '' : String(minutes % 60)
  const save = (hours?: number, mins?: number) =>
    onSave(hours == null && mins == null ? undefined : (hours ?? 0) * 60 + (mins ?? 0))
  return (
    <span className="duration">
      <DraftInput value={h} inputMode="numeric" aria-label="Heures" onSave={(v) => save(parseNumber(v), parseNumber(m))} /> h
      <DraftInput value={m} inputMode="numeric" aria-label="Minutes" onSave={(v) => save(parseNumber(h), parseNumber(v))} /> min
    </span>
  )
}

interface OptionProps {
  routeId: string
  option: RouteOption
  road: ReturnType<typeof useRoadGeometry>
}

function RoadStatus({ option, road }: Omit<OptionProps, 'routeId'>) {
  if (!isRoadMode(option.mode)) return <span className="muted">Tracé en arc sur la carte</span>
  if (road.loading === option.id) return <span className="muted">Calcul de l'itinéraire…</span>
  return (
    <span className="muted">
      {option.distanceKm != null && `${option.distanceKm} km par la route · `}
      <button className="link" onClick={() => road.compute(option, false)}>
        {option.geometry ? 'Recalculer' : "Calculer l'itinéraire"}
      </button>
    </span>
  )
}

function OptionRow({ routeId, option, road }: OptionProps) {
  const save = (changes: Partial<RouteOption>) => updateRouteOption(routeId, option.id, changes)
  const changeMode = async (mode: TransportMode) => {
    await save({ mode, geometry: undefined, distanceKm: undefined })
    if (isRoadMode(mode)) road.compute({ ...option, mode, durationMin: undefined })
  }
  return (
    <li className="option" style={{ '--mode': MODE_INFO[option.mode].color } as React.CSSProperties}>
      <div className="option-line">
        <select value={option.mode} aria-label="Moyen de transport" onChange={(e) => changeMode(e.target.value as TransportMode)}>
          {TRANSPORT_MODES.map((m) => <option key={m} value={m}>{MODE_INFO[m].icon} {MODE_INFO[m].label}</option>)}
        </select>
        <DurationFields minutes={option.durationMin} onSave={(durationMin) => save({ durationMin })} />
        <span className="price">
          <DraftInput value={option.price?.toString() ?? ''} inputMode="decimal" placeholder="Prix" aria-label="Prix"
            onSave={(p) => save({ price: parseNumber(p) })} />
          <select value={option.currency} aria-label="Devise" onChange={(e) => save({ currency: e.target.value })}>
            {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </span>
        <button className="icon" onClick={() => deleteRouteOption(routeId, option.id)} aria-label="Supprimer cette option">×</button>
      </div>
      <DraftInput className="option-notes" value={option.notes ?? ''} placeholder="Notes (compagnie, horaires, réservation…)"
        onSave={(notes) => save({ notes: notes || undefined })} />
      <RoadStatus option={option} road={road} />
    </li>
  )
}

function AddOption({ routeId, road }: { routeId: string; road: ReturnType<typeof useRoadGeometry> }) {
  const add = async (mode: TransportMode) => {
    const option = newRouteOption(mode)
    await addRouteOption(routeId, option)
    road.compute(option)
  }
  return (
    <div className="mode-picker">
      {TRANSPORT_MODES.map((m) => (
        <button key={m} className="chip-btn" onClick={() => add(m)}>{MODE_INFO[m].icon} {MODE_INFO[m].label}</button>
      ))}
    </div>
  )
}

function EditorBody({ route, from, to, onClose }: { route: Route; from?: Place; to?: Place; onClose: () => void }) {
  const road = useRoadGeometry(route.id, from, to)
  const remove = async () => {
    if (!confirm('Supprimer ce trajet ?')) return
    onClose()
    await deleteRoute(route.id)
  }
  return (
    <aside className="side-panel" aria-label="Trajet">
      <header className="panel-header">
        <RouteTitle from={from} to={to} />
        <button className="icon" onClick={onClose} aria-label="Fermer">×</button>
      </header>
      <ul className="option-list">
        {route.options.map((o) => <OptionRow key={o.id} routeId={route.id} option={o} road={road} />)}
      </ul>
      {road.error && <p className="error">{road.error}</p>}
      <h4>Ajouter un moyen de transport</h4>
      <AddOption routeId={route.id} road={road} />
      <footer className="panel-footer"><button className="ghost danger" onClick={remove}>Supprimer le trajet</button></footer>
    </aside>
  )
}

export function RouteEditor({ data }: { data: TripData }) {
  const id = useUI((s) => s.editingRouteId)
  const editRoute = useUI((s) => s.editRoute)
  const route = data.routes.find((r) => r.id === id)
  if (!route) return null
  return (
    <EditorBody key={route.id} route={route} onClose={() => editRoute(null)}
      from={data.placeById.get(route.fromPlaceId)} to={data.placeById.get(route.toPlaceId)} />
  )
}

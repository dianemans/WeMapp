import type { Place, Route } from '../db/types'
import { MODE_INFO } from '../map/transport'
import { useUI } from '../state/store'
import { formatDuration, formatPrice } from './format'

export function RouteTitle({ from, to }: { from?: Place; to?: Place }) {
  return <h3 className="route-title">{from?.name ?? '?'} <span aria-hidden>→</span> {to?.name ?? '?'}</h3>
}

export function OptionSummary({ route }: { route: Route }) {
  if (!route.options.length) return <p className="muted">Aucun moyen de transport renseigné</p>
  return (
    <ul className="option-summary">
      {route.options.map((o) => (
        <li key={o.id}>
          <span className="mode-dot" style={{ background: MODE_INFO[o.mode].color }} />
          <span>{MODE_INFO[o.mode].icon} {MODE_INFO[o.mode].label}</span>
          <span className="num">{formatDuration(o.durationMin)}</span>
          <span className="num">{formatPrice(o.price, o.currency)}</span>
        </li>
      ))}
    </ul>
  )
}

export function RouteCard({ route, from, to }: { route: Route; from?: Place; to?: Place }) {
  const editRoute = useUI((s) => s.editRoute)
  return (
    <article className="route-card">
      <RouteTitle from={from} to={to} />
      <OptionSummary route={route} />
      <footer className="card-actions">
        <button className="primary" onClick={() => editRoute(route.id)}>Modifier</button>
      </footer>
    </article>
  )
}

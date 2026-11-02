import type { TripData } from '../state/useTripData'

export function Legend({ data }: { data: TripData }) {
  if (!data.places.length) {
    return <p className="hint">Cherche un lieu en haut, ou fais un clic droit sur la carte pour en ajouter un.</p>
  }
  const used = data.categories.filter((c) => data.places.some((p) => p.categoryId === c.id))
  return (
    <ul className="legend" aria-label="Légende">
      {used.map((c) => (
        <li key={c.id}><span className="mode-dot" style={{ background: c.color }} />{c.name}</li>
      ))}
    </ul>
  )
}

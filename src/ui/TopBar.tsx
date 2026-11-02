import { useUI } from '../state/store'
import { SearchBox } from './SearchBox'

export function TopBar({ defaultCategoryId }: { defaultCategoryId?: string }) {
  const { basemap, toggleBasemap, routePick, setRoutePick, panel, setPanel } = useUI()
  const toggle = (p: 'categories' | 'data') => setPanel(panel === p ? null : p)
  return (
    <header className="top-bar">
      <span className="brand">WeMapp</span>
      <SearchBox defaultCategoryId={defaultCategoryId} />
      <div className="segmented" role="group" aria-label="Fond de carte">
        <button aria-pressed={basemap === 'map'} onClick={() => basemap !== 'map' && toggleBasemap()}>Carte</button>
        <button aria-pressed={basemap === 'satellite'} onClick={() => basemap !== 'satellite' && toggleBasemap()}>Satellite</button>
      </div>
      <button className={routePick ? 'primary' : 'ghost'} onClick={() => setRoutePick(routePick ? null : { fromId: null })}>
        Tracer un trajet
      </button>
      <button className="ghost" aria-pressed={panel === 'categories'} onClick={() => toggle('categories')}>Types</button>
      <button className="ghost" aria-pressed={panel === 'data'} onClick={() => toggle('data')}>Données</button>
    </header>
  )
}

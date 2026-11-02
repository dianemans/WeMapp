import { useEffect } from 'react'
import { seedCategories } from './db/categories'
import { MapView } from './map/MapView'
import { useUI } from './state/store'
import { useTripData, type TripData } from './state/useTripData'
import { CategoryManager } from './ui/CategoryManager'
import { ContextMenu } from './ui/ContextMenu'
import { DataPanel } from './ui/DataPanel'
import { Legend } from './ui/Legend'
import { PlaceFullView } from './ui/PlaceFullView'
import { RouteEditor } from './ui/RouteEditor'
import { RoutePickBanner } from './ui/RoutePickBanner'
import { SelectionPopup } from './ui/Selection'
import { TopBar } from './ui/TopBar'

function Panels({ data }: { data: TripData }) {
  const panel = useUI((s) => s.panel)
  const close = () => useUI.getState().setPanel(null)
  if (panel === 'categories') return <CategoryManager data={data} onClose={close} />
  if (panel === 'data') return <DataPanel data={data} onClose={close} />
  return null
}

export function App() {
  const data = useTripData()
  useEffect(() => { seedCategories() }, [])
  const defaultCategoryId = data.categories[0]?.id
  return (
    <div className="app">
      <MapView data={data}>{(map) => <SelectionPopup map={map} data={data} />}</MapView>
      <TopBar defaultCategoryId={defaultCategoryId} />
      <RoutePickBanner data={data} />
      <Legend data={data} />
      <ContextMenu defaultCategoryId={defaultCategoryId} />
      <Panels data={data} />
      <RouteEditor data={data} />
      <PlaceFullView data={data} />
    </div>
  )
}

import { addPlace } from '../db/places'
import { reverseGeocode } from '../services/nominatim'
import { useUI, type ContextMenu as Menu } from '../state/store'

async function addPlaceAt(menu: Menu, categoryId: string) {
  const { setContextMenu, expandPlace } = useUI.getState()
  setContextMenu(null)
  const name = (await reverseGeocode(menu.lng, menu.lat)) ?? 'Nouveau lieu'
  const place = await addPlace({ name, lng: menu.lng, lat: menu.lat, categoryId })
  expandPlace(place.id)
}

export function ContextMenu({ defaultCategoryId }: { defaultCategoryId?: string }) {
  const menu = useUI((s) => s.contextMenu)
  if (!menu || !defaultCategoryId) return null
  return (
    <div className="context-menu" style={{ left: menu.x, top: menu.y }} role="menu">
      <button role="menuitem" onClick={() => addPlaceAt(menu, defaultCategoryId)}>📍 Ajouter un lieu ici</button>
    </div>
  )
}

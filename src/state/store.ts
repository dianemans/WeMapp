import { create } from 'zustand'

export type Basemap = 'map' | 'satellite'
export type Selection =
  | { kind: 'place'; id: string }
  | { kind: 'route'; id: string; lng: number; lat: number }
  | null
export type Panel = 'categories' | 'data' | null

export interface ContextMenu {
  lng: number
  lat: number
  x: number
  y: number
}

export interface FlyTarget {
  lng: number
  lat: number
  zoom?: number
}

interface UIState {
  basemap: Basemap
  selection: Selection
  expandedPlaceId: string | null
  editingRouteId: string | null
  routePick: { fromId: string | null } | null
  contextMenu: ContextMenu | null
  panel: Panel
  flyTarget: FlyTarget | null
  toggleBasemap: () => void
  select: (selection: Selection) => void
  expandPlace: (id: string | null) => void
  editRoute: (id: string | null) => void
  setRoutePick: (pick: { fromId: string | null } | null) => void
  setContextMenu: (menu: ContextMenu | null) => void
  setPanel: (panel: Panel) => void
  flyTo: (target: FlyTarget | null) => void
}

export const useUI = create<UIState>((set) => ({
  basemap: 'map',
  selection: null,
  expandedPlaceId: null,
  editingRouteId: null,
  routePick: null,
  contextMenu: null,
  panel: null,
  flyTarget: null,
  toggleBasemap: () => set((s) => ({ basemap: s.basemap === 'map' ? 'satellite' : 'map' })),
  select: (selection) => set({ selection, contextMenu: null }),
  expandPlace: (expandedPlaceId) => set({ expandedPlaceId, selection: null }),
  editRoute: (editingRouteId) => set({ editingRouteId, selection: null }),
  setRoutePick: (routePick) => set({ routePick, selection: null }),
  setContextMenu: (contextMenu) => set({ contextMenu }),
  setPanel: (panel) => set({ panel }),
  flyTo: (flyTarget) => set({ flyTarget }),
}))

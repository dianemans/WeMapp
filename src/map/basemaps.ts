import type { StyleSpecification } from 'maplibre-gl'
import type { Basemap } from '../state/store'

export const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf'
export const LABEL_FONT = ['Noto Sans Regular']

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services'
const ESRI_ATTRIBUTION =
  'Imagerie © Esri — Esri, Maxar, Earthstar Geographics et la communauté des utilisateurs SIG'

const satellite: StyleSpecification = {
  version: 8,
  glyphs: GLYPHS,
  sources: {
    imagery: {
      type: 'raster', tileSize: 256, maxzoom: 19, attribution: ESRI_ATTRIBUTION,
      tiles: [`${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`],
    },
    labels: {
      type: 'raster', tileSize: 256, maxzoom: 19,
      tiles: [`${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`],
    },
  },
  layers: [
    { id: 'imagery', type: 'raster', source: 'imagery' },
    { id: 'labels', type: 'raster', source: 'labels' },
  ],
}

export const BASEMAP_STYLE: Record<Basemap, string | StyleSpecification> = {
  map: 'https://tiles.openfreemap.org/styles/liberty',
  satellite,
}

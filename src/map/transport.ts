import type { TransportMode } from '../db/types'

export const MODE_INFO: Record<TransportMode, { label: string; icon: string; color: string }> = {
  car: { label: 'Voiture', icon: '🚗', color: '#d1495b' },
  bike: { label: 'Vélo', icon: '🚲', color: '#2a9d8f' },
  walk: { label: 'À pied', icon: '🥾', color: '#8a5a44' },
  train: { label: 'Train', icon: '🚆', color: '#3d5a80' },
  bus: { label: 'Bus', icon: '🚌', color: '#e9a23b' },
  plane: { label: 'Avion', icon: '✈️', color: '#7b2cbf' },
  ferry: { label: 'Ferry', icon: '⛴️', color: '#0077b6' },
  other: { label: 'Autre', icon: '•', color: '#6c757d' },
}

export const NO_OPTION_COLOR = '#8d99ae'

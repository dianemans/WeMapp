import { useState } from 'react'
import { updateRouteOption } from '../db/routes'
import type { Place, RouteOption } from '../db/types'
import { fetchRoadRoute, isRoadMode } from '../services/osrm'

export function useRoadGeometry(routeId: string, from?: Place, to?: Place) {
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function compute(option: RouteOption, keepDuration = true) {
    if (!from || !to || !isRoadMode(option.mode)) return
    setLoading(option.id)
    setError(null)
    try {
      const road = await fetchRoadRoute(option.mode, [from.lng, from.lat], [to.lng, to.lat])
      await updateRouteOption(routeId, option.id, {
        geometry: road.geometry,
        distanceKm: road.distanceKm,
        durationMin: keepDuration && option.durationMin != null ? option.durationMin : road.durationMin,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : "Impossible de calculer l'itinéraire")
    } finally {
      setLoading(null)
    }
  }

  return { compute, loading, error }
}

import { db, newId } from './db'
import type { Route, RouteOption, TransportMode } from './types'

export async function addRoute(fromPlaceId: string, toPlaceId: string) {
  const route: Route = { id: newId(), fromPlaceId, toPlaceId, options: [] }
  await db.routes.add(route)
  return route
}

export const newRouteOption = (mode: TransportMode): RouteOption => ({ id: newId(), mode, currency: 'EUR' })

/** Read-modify-write inside a transaction, so two fields saved in quick succession don't overwrite each other. */
function modifyOptions(routeId: string, change: (options: RouteOption[]) => RouteOption[]) {
  return db.transaction('rw', db.routes, async () => {
    const route = await db.routes.get(routeId)
    if (route) await db.routes.update(routeId, { options: change(route.options) })
  })
}

export const addRouteOption = (routeId: string, option: RouteOption) =>
  modifyOptions(routeId, (options) => [...options, option])

export const updateRouteOption = (routeId: string, optionId: string, changes: Partial<RouteOption>) =>
  modifyOptions(routeId, (options) => options.map((o) => (o.id === optionId ? { ...o, ...changes } : o)))

export const deleteRouteOption = (routeId: string, optionId: string) =>
  modifyOptions(routeId, (options) => options.filter((o) => o.id !== optionId))

export const deleteRoute = (id: string) => db.routes.delete(id)

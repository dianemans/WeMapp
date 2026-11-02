import type { LngLat } from '../db/types'

const toRad = (d: number) => (d * Math.PI) / 180
const toDeg = (r: number) => (r * 180) / Math.PI

function toVector([lng, lat]: LngLat) {
  const [l, p] = [toRad(lng), toRad(lat)]
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)]
}

function toLngLat([x, y, z]: number[]): LngLat {
  return [toDeg(Math.atan2(y, x)), toDeg(Math.atan2(z, Math.hypot(x, y)))]
}

/** Keeps consecutive longitudes within 180° so a line crossing the antimeridian is drawn the short way. */
export function unwrap(points: LngLat[]): LngLat[] {
  const out: LngLat[] = []
  for (const [lng, lat] of points) {
    const prev = out[out.length - 1]
    let l = lng
    while (prev && l - prev[0] > 180) l -= 360
    while (prev && l - prev[0] < -180) l += 360
    out.push([l, lat])
  }
  return out
}

export function greatCircle(from: LngLat, to: LngLat, steps = 64): LngLat[] {
  const a = toVector(from)
  const b = toVector(to)
  const dot = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))
  const angle = Math.acos(dot)
  if (angle < 1e-9) return [from, to]
  const points: LngLat[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const wa = Math.sin((1 - t) * angle) / Math.sin(angle)
    const wb = Math.sin(t * angle) / Math.sin(angle)
    points.push(toLngLat(a.map((v, k) => wa * v + wb * b[k])))
  }
  return unwrap(points)
}

interface Place {
  lat: number
  lon: number
}

const EARTH_RADIUS_KM = 6371
const rad = (deg: number) => (deg * Math.PI) / 180

/** Great-circle distance, in whole kilometres. */
export function distanceKm(a: Place, b: Place): number {
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return Math.round(2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h)))
}

const COMPASS = [
  ['↑', 'north'],
  ['↗', 'north-east'],
  ['→', 'east'],
  ['↘', 'south-east'],
  ['↓', 'south'],
  ['↙', 'south-west'],
  ['←', 'west'],
  ['↖', 'north-west'],
] as const

/** Compass direction to travel from `a` to reach `b`. */
export function directionTo(a: Place, b: Place): { arrow: string; direction: string } {
  const dLon = rad(b.lon - a.lon)
  const y = Math.sin(dLon) * Math.cos(rad(b.lat))
  const x =
    Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(dLon)
  const bearing = (Math.atan2(y, x) * 180) / Math.PI + 360
  const [arrow, direction] = COMPASS[Math.round(bearing / 45) % 8]!
  return { arrow, direction }
}

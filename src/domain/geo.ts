interface Spot {
  lat: number
  lon: number
}

const EARTH_RADIUS_KM = 6371
const rad = (deg: number) => (deg * Math.PI) / 180

/** Great-circle distance, in whole kilometres. */
export function distanceKm(a: Spot, b: Spot): number {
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

/**
 * Compass direction to travel from `a` to reach `b`, keeping one heading all the way.
 * That matches how a flat map looks: the shortest flight from Delhi to New York starts
 * northwards, but players expect to be pointed west.
 */
export function directionTo(a: Spot, b: Spot): { arrow: string; direction: string } {
  const dLon = ((((b.lon - a.lon + 180) % 360) + 360) % 360) - 180 // the short way round
  const stretched = (lat: number) => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2))
  const bearing = (Math.atan2(rad(dLon), stretched(b.lat) - stretched(a.lat)) * 180) / Math.PI + 360
  const [arrow, direction] = COMPASS[Math.round(bearing / 45) % 8]!
  return { arrow, direction }
}

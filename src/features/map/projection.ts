import type { Point } from '../../domain/types'

const mercatorY = (lat: number) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI

export interface Projection {
  width: number
  height: number
  project: (p: Point) => Point
}

/** Mercator projection that fits the given points to a width, with padding around them. */
export function fit(points: Point[], width: number, padding: number): Projection {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => mercatorY(p[1]))
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const scale = (width - padding * 2) / Math.max(maxX - minX, 1e-6)
  return {
    width,
    height: (maxY - minY) * scale + padding * 2,
    project: ([lon, lat]) => [(lon - minX) * scale + padding, (maxY - mercatorY(lat)) * scale + padding],
  }
}

export function toPath(rings: Point[][], { project }: Projection): string {
  return rings
    .map((ring) => 'M' + ring.map((p) => project(p).map((n) => n.toFixed(1)).join(',')).join('L') + 'Z')
    .join('')
}

import type { Point } from '../../domain/types'

/** Keeps shapes true, for outlines and for India. */
export const mercator = (lat: number) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI

/** Like Mercator, but without blowing up the far north as much. Used for the whole world. */
export const miller = (lat: number) => mercator(lat * 0.8) / 0.8

export interface Projection {
  width: number
  height: number
  project: (p: Point) => Point
}

/** Fits the given points to a width, with padding around them. */
export function fit(points: Point[], width: number, padding: number, stretch = mercator): Projection {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => stretch(p[1]))
  const least = (ns: number[]) => ns.reduce((a, b) => Math.min(a, b))
  const most = (ns: number[]) => ns.reduce((a, b) => Math.max(a, b))
  const [minX, maxX, minY, maxY] = [least(xs), most(xs), least(ys), most(ys)]
  const scale = (width - padding * 2) / Math.max(maxX - minX, 1e-6)
  return {
    width,
    height: (maxY - minY) * scale + padding * 2,
    project: ([lon, lat]) => [(lon - minX) * scale + padding, (maxY - stretch(lat)) * scale + padding],
  }
}

export function toPath(rings: Point[][], { project }: Projection): string {
  return rings
    .map((ring) => 'M' + ring.map((p) => project(p).map((n) => n.toFixed(1)).join(',')).join('L') + 'Z')
    .join('')
}

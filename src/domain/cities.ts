import citiesJson from '../data/cities.json'
import outlinesJson from '../data/outlines.json'
import puzzlesJson from '../data/puzzles.json'
import type { City, Outline, Puzzle } from './types'

export const CITIES: City[] = citiesJson
export const PUZZLES: Puzzle[] = puzzlesJson
export const OUTLINES = outlinesJson as unknown as Record<string, Outline>

const cityById = new Map(CITIES.map((c) => [c.id, c]))
const puzzleById = new Map(PUZZLES.map((p) => [p.id, p]))

export const getCity = (id: string) => cityById.get(id)
export const getPuzzle = (id: string) => puzzleById.get(id)

const normalise = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')

export interface CityMatch {
  city: City
  /** The old name that matched, when the current name did not. */
  alias?: string
}

/** Cities matching what was typed. Current names come before old ones. */
export function searchCities(query: string, exclude: string[] = [], limit = 6): CityMatch[] {
  const q = normalise(query)
  if (!q) return []
  const found: (CityMatch & { rank: number })[] = []
  for (const city of CITIES) {
    if (exclude.includes(city.id)) continue
    const name = normalise(city.name)
    const alias = city.aliases.find((a) => normalise(a).startsWith(q))
    if (name.startsWith(q)) found.push({ city, rank: name === q ? 0 : 1 })
    else if (alias) found.push({ city, alias, rank: normalise(alias) === q ? 0 : 2 })
    else if (q.length > 2 && name.includes(q)) found.push({ city, rank: 3 })
  }
  return found.sort((a, b) => a.rank - b.rank || a.city.name.localeCompare(b.city.name)).slice(0, limit)
}

import { MODES, MODE_IDS, type Mode } from './modes'
import type { Place, PlaceKind } from './types'

const ALL = MODE_IDS.map((id) => MODES[id])
const placeById = new Map(ALL.flatMap((m) => m.places).map((p) => [p.id, p]))
const puzzleById = new Map(ALL.flatMap((m) => m.puzzles).map((p) => [p.id, p]))

export const getPlace = (id: string) => placeById.get(id)
export const getPuzzle = (id: string) => puzzleById.get(id)

const KIND_MODE: Record<PlaceKind, Mode> = { city: MODES.india, country: MODES.world, landmark: MODES.world }
export const modeOf = (place: Place) => KIND_MODE[place.kind]

export const PLURAL: Record<PlaceKind, string> = { city: 'cities', country: 'countries', landmark: 'landmarks' }

/** Lower case letters and digits only, so accents, spaces and hyphens never matter. */
const normalise = (s: string) =>
  s
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

export interface PlaceMatch {
  place: Place
  /** The other name that matched, when the main name did not. */
  alias?: string
}

/** Places of one kind matching what was typed. Main names come before other ones. */
export function searchPlaces(query: string, kind: PlaceKind, exclude: string[] = [], limit = 6): PlaceMatch[] {
  const q = normalise(query)
  if (!q) return []
  const found: (PlaceMatch & { rank: number })[] = []
  for (const place of KIND_MODE[kind].places) {
    if (place.kind !== kind || exclude.includes(place.id)) continue
    const name = normalise(place.name)
    const alias = place.aliases.find((a) => normalise(a).startsWith(q))
    if (name.startsWith(q)) found.push({ place, rank: name === q ? 0 : 1 })
    else if (alias) found.push({ place, alias, rank: normalise(alias) === q ? 0 : 2 })
    else if (q.length > 2 && name.includes(q)) found.push({ place, rank: 3 })
  }
  return found.sort((a, b) => a.rank - b.rank || a.place.name.localeCompare(b.place.name)).slice(0, limit)
}

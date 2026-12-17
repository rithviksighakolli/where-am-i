import indiaCities from '../data/india/cities.json'
import indiaOutlines from '../data/india/outlines.json'
import indiaPuzzles from '../data/india/puzzles.json'
import worldCountries from '../data/world/countries.json'
import worldLandmarks from '../data/world/landmarks.json'
import worldOutlines from '../data/world/outlines.json'
import worldPuzzles from '../data/world/puzzles.json'
import type { ModeId, Outline, Place, PlaceKind, Puzzle } from './types'

/** Everything that differs between guessing in India and around the world. */
export interface Mode {
  id: ModeId
  name: string
  /** What one puzzle is called, such as "city". */
  noun: string
  nouns: string
  places: Place[]
  /** The daily schedule, in order. Append new puzzles at the end. */
  puzzles: Puzzle[]
  outlines: Record<string, Outline>
  /** Distances, in km, up to which a guess counts as near or warm. */
  near: number
  warm: number
}

const ofKind = (kind: PlaceKind, places: Omit<Place, 'kind'>[]): Place[] => places.map((p) => ({ ...p, kind }))

export const MODES: Record<ModeId, Mode> = {
  india: {
    id: 'india',
    name: 'India',
    noun: 'city',
    nouns: 'cities',
    places: ofKind('city', indiaCities),
    puzzles: indiaPuzzles,
    outlines: indiaOutlines as unknown as Record<string, Outline>,
    near: 250,
    warm: 750,
  },
  world: {
    id: 'world',
    name: 'World',
    noun: 'place',
    nouns: 'places',
    places: [...ofKind('country', worldCountries), ...ofKind('landmark', worldLandmarks)],
    puzzles: worldPuzzles,
    outlines: worldOutlines as unknown as Record<string, Outline>,
    near: 1500,
    warm: 4000,
  },
}

export const MODE_IDS = Object.keys(MODES) as ModeId[]

export const isModeId = (value: unknown): value is ModeId => MODE_IDS.includes(value as ModeId)

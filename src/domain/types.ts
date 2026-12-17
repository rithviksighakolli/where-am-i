export type ModeId = 'india' | 'world'

export type PlaceKind = 'city' | 'country' | 'landmark'

/** Anything that can be guessed. Ids are unique across both modes. */
export interface Place {
  id: string
  kind: PlaceKind
  name: string
  /** State for a city, continent for a country, country for a landmark. */
  region: string
  aliases: string[]
  lat: number
  lon: number
}

export interface Puzzle {
  id: string
  /** Name in the local language; empty when it looks the same as another name shown. */
  local: string
  /** Name in Hindi, for Indian cities. */
  hindi?: string
  /** Hardest first. Five, with the outline slotted in between, or six where there is no outline. */
  clues: string[]
  fact: string
}

export type Point = [lon: number, lat: number]

export interface Outline {
  kind: 'city' | 'district' | 'country'
  rings: Point[][]
}

export type Clue = { type: 'text'; text: string } | { type: 'outline'; outline: Outline }

export type Status = 'playing' | 'won' | 'lost'

export interface GuessResult {
  place: Place
  km: number
  /** Arrow pointing from the guess towards the answer; empty when correct. */
  arrow: string
  direction: string
  heat: Heat
}

export type Heat = 'correct' | 'near' | 'warm' | 'far'

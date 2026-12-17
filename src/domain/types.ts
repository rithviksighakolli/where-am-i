export interface City {
  id: string
  name: string
  state: string
  aliases: string[]
  lat: number
  lon: number
}

export interface Puzzle {
  id: string
  /** Name in the regional script; empty when that is the same as Hindi. */
  local: string
  hindi: string
  /** Hardest first. Five, with the outline slotted in between, or six where there is no outline. */
  clues: string[]
  fact: string
}

export type Point = [lon: number, lat: number]

export interface Outline {
  kind: 'city' | 'district'
  ring: Point[]
}

export type Clue = { type: 'text'; text: string } | { type: 'outline'; outline: Outline }

export type Status = 'playing' | 'won' | 'lost'

export interface GuessResult {
  city: City
  km: number
  /** Arrow pointing from the guess towards the answer; empty when correct. */
  arrow: string
  direction: string
  heat: Heat
}

export type Heat = 'correct' | 'near' | 'warm' | 'far'

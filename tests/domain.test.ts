import { describe, expect, it } from 'vitest'
import india from '../src/data/india/map.json'
import world from '../src/data/world/map.json'
import { decodeChallenge, encodeChallenge } from '../src/domain/challenge'
import { dailyPuzzle, practicePool, puzzleDate, msUntilNextPuzzle, puzzleNumber } from '../src/domain/daily'
import { MAX_GUESSES, cleanGuesses, cluesFor, evaluate, statusOf } from '../src/domain/game'
import { MODES } from '../src/domain/modes'
import { getPlace, modeOf, searchPlaces } from '../src/domain/places'
import { shareText } from '../src/domain/share'
import { computeStats } from '../src/domain/stats'

const place = (id: string) => getPlace(id)!
const ALL = Object.values(MODES)
const PLACES = ALL.flatMap((m) => m.places)
const PUZZLES = ALL.flatMap((m) => m.puzzles)

describe('data', () => {
  it('uses each id once, across both modes', () => {
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length)
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length)
  })

  it.each(PUZZLES.map((p) => [p.id, p] as const))('%s is a complete puzzle', (id, puzzle) => {
    const c = place(id)
    expect(cluesFor(puzzle)).toHaveLength(MAX_GUESSES)
    const text = puzzle.clues.join(' ').toLowerCase()
    for (const name of [c.name, ...c.aliases]) expect(text).not.toMatch(new RegExp(`\\b${name.toLowerCase()}\\b`))
    expect(puzzle.fact).toMatch(/\."?$/)
    // The outline must really surround, or sit next to, the place.
    const ring = modeOf(c).outlines[id]?.rings.flat()
    if (!ring) return
    const lons = ring.map((p) => p[0])
    const lats = ring.map((p) => p[1])
    expect(c.lon).toBeGreaterThan(Math.min(...lons) - 0.05)
    expect(c.lon).toBeLessThan(Math.max(...lons) + 0.05)
    expect(c.lat).toBeGreaterThan(Math.min(...lats) - 0.05)
    expect(c.lat).toBeLessThan(Math.max(...lats) + 0.05)
  })

  it('draws the whole of India', () => {
    const lats = india.flat().map((p) => p[1]!)
    expect(Math.max(...lats)).toBeGreaterThan(37)
    expect(Math.min(...lats)).toBeLessThan(7)
  })

  it('has every country on the world map, with India as India draws it', () => {
    const countries = MODES.world.places.filter((p) => p.kind === 'country')
    expect(countries).toHaveLength(195)
    for (const c of countries) expect(world).toHaveProperty(c.id)
    expect(Math.max(...world.india.flat().map((p) => p[1]!))).toBeGreaterThan(37)
  })

  it('mixes countries and landmarks in the world schedule', () => {
    const kinds = MODES.world.puzzles.slice(0, 5).map((p) => place(p.id).kind)
    expect(kinds).toEqual(['country', 'landmark', 'country', 'country', 'landmark'])
  })
})

describe('guessing', () => {
  it('measures distance and direction', () => {
    const r = evaluate(place('new-delhi'), place('mumbai'))
    expect(r.km).toBeGreaterThan(1130)
    expect(r.km).toBeLessThan(1170)
    expect(r.direction).toBe('south-west')
    expect(evaluate(place('chennai'), place('new-delhi')).arrow).toBe('↑')
  })

  it('points along the flat map and across the date line', () => {
    expect(evaluate(place('india'), place('united-states')).direction).toBe('west')
    expect(evaluate(place('japan'), place('united-states')).direction).toBe('east')
  })

  it('judges distance on the scale of the mode', () => {
    expect(evaluate(place('new-delhi'), place('mumbai')).heat).toBe('far')
    expect(evaluate(place('italy'), place('greece')).heat).toBe('near')
    expect(evaluate(place('london-eye'), place('big-ben'))).toMatchObject({ km: 1, heat: 'near' })
  })

  it('wins, loses and keeps playing', () => {
    const wrong = ['agra', 'patna', 'surat', 'leh', 'gaya', 'puri']
    expect(statusOf([], 'pune')).toBe('playing')
    expect(statusOf(wrong, 'pune')).toBe('lost')
    expect(statusOf([...wrong.slice(0, 5), 'pune'], 'pune')).toBe('won')
  })

  it('finds cities by old name and skips used ones', () => {
    expect(searchPlaces('bangal', 'city')[0]).toMatchObject({ place: { id: 'bengaluru' }, alias: 'Bangalore' })
    expect(searchPlaces('  Vizag ', 'city')[0]?.place.id).toBe('visakhapatnam')
    expect(searchPlaces('ma', 'city')[0]?.place.id).toBe('madurai') // not Chennai, once Madras
    expect(searchPlaces('pune', 'city', ['pune'])).toEqual([])
    expect(searchPlaces('', 'city')).toEqual([])
  })

  it('finds only the kind being asked for', () => {
    expect(searchPlaces('turkey', 'country')[0]).toMatchObject({ place: { id: 'turkiye' }, alias: 'Turkey' })
    expect(searchPlaces('cote d ivoire', 'country')[0]?.place.name).toBe("Côte d'Ivoire")
    expect(searchPlaces('sagrada familia', 'landmark')[0]?.place.id).toBe('sagrada-familia')
    expect(searchPlaces('taipei 101', 'landmark')[0]?.place.id).toBe('taipei-101')
    expect(searchPlaces('eiffel', 'country')).toEqual([])
    expect(searchPlaces('congo', 'country').map((m) => m.place.id).sort()).toEqual(['dr-congo', 'republic-of-the-congo'])
  })

  it('repairs damaged saved games', () => {
    expect(cleanGuesses('nope', 'pune')).toEqual([])
    expect(cleanGuesses(['agra', 'agra', 7, 'atlantis', 'pune', 'leh'], 'pune')).toEqual(['agra', 'pune'])
    expect(cleanGuesses(['agra', 'eiffel-tower', 'france'], 'japan')).toEqual(['france'])
  })
})

describe('daily puzzle', () => {
  it('turns over at midnight in India', () => {
    expect(puzzleNumber(Date.parse('2026-12-17T23:59:59+05:30'))).toBe(1)
    expect(puzzleNumber(Date.parse('2026-12-18T00:00:00+05:30'))).toBe(2)
    expect(msUntilNextPuzzle(Date.parse('2026-12-17T23:00:00+05:30'))).toBe(3_600_000)
  })
  it('names the day of a puzzle', () => expect(puzzleDate(16)).toMatch(/^1 January/))
  it.each(ALL)('keeps upcoming $nouns out of $name practice', (mode) => {
    const pool = practicePool(mode, 5)
    expect(pool.length).toBeGreaterThan(5)
    for (let n = 5; n < 13; n++) expect(pool).not.toContain(dailyPuzzle(mode, n))
  })
  it.each(ALL)('repeats after the last $name puzzle', (mode) =>
    expect(dailyPuzzle(mode, mode.puzzles.length + 1)).toBe(dailyPuzzle(mode, 1)))
})

describe('sharing', () => {
  it('never names a place', () => {
    const results = ['new-delhi', 'madurai'].map((id) => evaluate(place(id), place('madurai')))
    const text = shareText('#1', results, 'https://x.test/')
    expect(text).toContain('#1  2/6')
    expect(text).toContain('🟩 Got it!')
    expect(text).not.toMatch(/delhi|madurai/i)
  })
  it('round-trips challenge codes and rejects bad ones', () => {
    for (const p of PUZZLES) expect(decodeChallenge(encodeChallenge(p.id))).toBe(p.id)
    expect(encodeChallenge('pune')).not.toContain('pune')
    for (const bad of ['', '%%%', 'abc', encodeChallenge('atlantis')]) expect(decodeChallenge(bad)).toBeNull()
  })
})

describe('stats', () => {
  it('keeps a streak until a day is missed or lost', () => {
    const won = (puzzle: number) => ({ puzzle, guesses: 3 })
    expect(computeStats([won(1), won(2)], 3).streak).toBe(2)
    expect(computeStats([won(1), won(2)], 4).streak).toBe(0)
    expect(computeStats([won(1), won(2), { puzzle: 3, guesses: null }], 3)).toMatchObject({
      streak: 0,
      best: 2,
      winRate: 67,
    })
  })
})

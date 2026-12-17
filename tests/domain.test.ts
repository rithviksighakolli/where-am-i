import { describe, expect, it } from 'vitest'
import india from '../src/data/india.json'
import { decodeChallenge, encodeChallenge } from '../src/domain/challenge'
import { CITIES, OUTLINES, PUZZLES, getCity, searchCities } from '../src/domain/cities'
import { dailyPuzzle, practicePool, puzzleDate, msUntilNextPuzzle, puzzleNumber } from '../src/domain/daily'
import { MAX_GUESSES, cleanGuesses, cluesFor, evaluate, statusOf } from '../src/domain/game'
import { shareText } from '../src/domain/share'
import { computeStats } from '../src/domain/stats'

const city = (id: string) => getCity(id)!

describe('data', () => {
  it('has unique city ids', () => expect(new Set(CITIES.map((c) => c.id)).size).toBe(CITIES.length))

  it.each(PUZZLES.map((p) => [p.id, p] as const))('%s is a complete puzzle', (id, puzzle) => {
    const c = city(id)
    expect(cluesFor(puzzle)).toHaveLength(MAX_GUESSES)
    const text = puzzle.clues.join(' ').toLowerCase()
    for (const name of [c.name, ...c.aliases]) expect(text).not.toContain(name.toLowerCase())
    // The outline must really surround, or sit next to, the city.
    const ring = OUTLINES[id]?.ring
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
})

describe('guessing', () => {
  it('measures distance and direction', () => {
    const r = evaluate(city('new-delhi'), city('mumbai'))
    expect(r.km).toBeGreaterThan(1130)
    expect(r.km).toBeLessThan(1170)
    expect(r.direction).toBe('south-west')
    expect(evaluate(city('chennai'), city('new-delhi')).arrow).toBe('↑')
  })

  it('wins, loses and keeps playing', () => {
    const wrong = ['agra', 'patna', 'surat', 'leh', 'gaya', 'puri']
    expect(statusOf([], 'pune')).toBe('playing')
    expect(statusOf(wrong, 'pune')).toBe('lost')
    expect(statusOf([...wrong.slice(0, 5), 'pune'], 'pune')).toBe('won')
  })

  it('finds cities by old name and skips used ones', () => {
    expect(searchCities('bangal')[0]).toMatchObject({ city: { id: 'bengaluru' }, alias: 'Bangalore' })
    expect(searchCities('  Vizag ')[0]?.city.id).toBe('visakhapatnam')
    expect(searchCities('ma')[0]?.city.id).toBe('madurai') // not Chennai, once Madras
    expect(searchCities('pune', ['pune'])).toEqual([])
    expect(searchCities('')).toEqual([])
  })

  it('repairs damaged saved games', () => {
    expect(cleanGuesses('nope', 'pune')).toEqual([])
    expect(cleanGuesses(['agra', 'agra', 7, 'atlantis', 'pune', 'leh'], 'pune')).toEqual(['agra', 'pune'])
  })
})

describe('daily puzzle', () => {
  it('turns over at midnight in India', () => {
    expect(puzzleNumber(Date.parse('2026-12-17T23:59:59+05:30'))).toBe(1)
    expect(puzzleNumber(Date.parse('2026-12-18T00:00:00+05:30'))).toBe(2)
    expect(msUntilNextPuzzle(Date.parse('2026-12-17T23:00:00+05:30'))).toBe(3_600_000)
  })
  it('names the day of a puzzle', () => expect(puzzleDate(16)).toMatch(/^1 January/))
  it('keeps upcoming cities out of practice', () => {
    const pool = practicePool(5)
    expect(pool.length).toBeGreaterThan(5)
    for (let n = 5; n < 13; n++) expect(pool).not.toContain(dailyPuzzle(n))
  })
  it('repeats after the last puzzle', () => expect(dailyPuzzle(PUZZLES.length + 1)).toBe(dailyPuzzle(1)))
})

describe('sharing', () => {
  it('never names a city', () => {
    const results = ['new-delhi', 'madurai'].map((id) => evaluate(city(id), city('madurai')))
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

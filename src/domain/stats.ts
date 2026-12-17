import { MAX_GUESSES } from './game'

export interface DayResult {
  puzzle: number
  /** Guesses used, or null when the place was not found. */
  guesses: number | null
}

export interface Stats {
  played: number
  winRate: number
  streak: number
  best: number
  distribution: number[]
}

export function computeStats(history: DayResult[], today: number): Stats {
  const wins = history.filter((d) => d.guesses !== null)
  const won = new Set(wins.map((d) => d.puzzle))
  const distribution = Array.from({ length: MAX_GUESSES }, (_, i) => wins.filter((d) => d.guesses === i + 1).length)

  let best = 0
  for (const day of won) {
    if (won.has(day - 1)) continue
    let length = 1
    while (won.has(day + length)) length++
    best = Math.max(best, length)
  }

  // Not having played yet today does not break a streak; losing today does.
  const playedToday = history.some((d) => d.puzzle === today)
  let streak = 0
  for (let day = playedToday ? today : today - 1; won.has(day); day--) streak++

  return {
    played: history.length,
    winRate: history.length ? Math.round((wins.length / history.length) * 100) : 0,
    streak,
    best,
    distribution,
  }
}

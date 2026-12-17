import { useEffect, useState, type ReactNode } from 'react'
import { ShareButton } from '../../components/ShareButton'
import { msUntilNextPuzzle } from '../../domain/daily'
import { shareText } from '../../domain/share'
import type { Game } from '../game/useGame'
import { Nameboard } from './Nameboard'

const PRAISE = ['First try. Incredible!', 'Brilliant!', 'Great guessing!', 'Nicely done!', 'Got there!', 'Just in time!']

export function Countdown({ noun }: { noun: string }) {
  const [ms, setMs] = useState(msUntilNextPuzzle)
  useEffect(() => {
    const timer = setInterval(() => setMs(msUntilNextPuzzle()), 1000)
    return () => clearInterval(timer)
  }, [])
  const s = Math.floor(ms / 1000)
  const clock = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':')
  return (
    <p className="text-soft">
      Next {noun} in <span className="text-ink font-semibold tabular-nums">{clock}</span>
    </p>
  )
}

export function ResultPanel({ game, title, url, children }: { game: Game; title: string; url: string; children?: ReactNode }) {
  const won = game.status === 'won'
  return (
    <section aria-label="Result" className="space-y-4">
      <h2 className="text-2xl font-extrabold">{won ? PRAISE[game.results.length - 1] : `Not this time. The ${game.answer.kind} was:`}</h2>
      <Nameboard place={game.answer} puzzle={game.puzzle} />
      <p className="text-lg leading-snug">{game.puzzle.fact}</p>
      <div className="flex flex-wrap items-center gap-3">
        <ShareButton text={shareText(title, game.results, url)} label="Share result" />
        {children}
      </div>
    </section>
  )
}

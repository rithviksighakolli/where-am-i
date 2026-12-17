import { useEffect, useState } from 'react'
import { appUrl, challengeUrl } from '../domain/challenge'
import { getPuzzle } from '../domain/cities'
import { dailyPuzzle, practicePool, puzzleDate } from '../domain/daily'
import type { DayResult } from '../domain/stats'
import type { Puzzle } from '../domain/types'
import { ChallengeModal } from '../features/challenge/ChallengeModal'
import { GameScreen } from '../features/game/GameScreen'
import { HelpModal } from '../features/help/HelpModal'
import { InstallButton } from '../features/install/InstallButton'
import { LeaderboardModal } from '../features/leaderboard/LeaderboardModal'
import { useScoreSync } from '../features/leaderboard/useScoreSync'
import { PastPage } from '../features/past/PastPage'
import { Countdown } from '../features/results/ResultPanel'
import { StatsModal } from '../features/stats/StatsModal'
import { load, remove, save } from '../services/storage'
import { useRoute } from './useRoute'
import { useToday } from './useToday'

type ModalName = 'help' | 'stats' | 'friends' | 'challenge'

/** Unlimited play, from cities that are not coming up soon as the daily one. */
function Practice({ today }: { today: number }) {
  const pool = practicePool(today)
  const [round, setRound] = useState(() => {
    const saved = pool.find((p) => p.id === load('practiceCity', ''))
    return { puzzle: saved ?? start(), number: 0 }
  })

  function start(previous?: Puzzle): Puzzle {
    const choices = pool.filter((p) => p !== previous)
    const puzzle = choices[Math.floor(Math.random() * choices.length)]!
    remove('practice')
    save('practiceCity', puzzle.id)
    return puzzle
  }

  function next() {
    setRound({ puzzle: start(round.puzzle), number: round.number + 1 })
    scrollTo(0, 0)
  }

  return (
    <GameScreen
      key={round.number}
      puzzle={round.puzzle}
      saveKey="practice"
      heading="Practice: play as often as you like"
      shareTitle="practice"
      shareUrl={challengeUrl(round.puzzle.id)}
      afterGame={
        <button className="btn-plain" onClick={next}>
          Next city
        </button>
      }
    />
  )
}

export function App() {
  const route = useRoute()
  const today = useToday()
  const puzzle = dailyPuzzle(today)
  const [history, setHistory] = useState(() => load<DayResult[]>('history', []))
  const [modal, setModal] = useState<ModalName | null>(() => (load('seenHelp', false) ? null : 'help'))
  useScoreSync(history, today)

  const isJoin = route.page === 'join'
  const isPastGame = route.page === 'past' && route.number !== undefined && route.number >= 1 && route.number < today
  const routeKey = JSON.stringify(route)
  useEffect(() => {
    scrollTo(0, 0)
  }, [routeKey])
  const todayScore = history.find((d) => d.puzzle === today)

  function closeModal() {
    save('seenHelp', true)
    setModal(null)
    if (isJoin) location.hash = '#/'
  }

  function finishDaily(guesses: number | null) {
    const next = [...history.filter((d) => d.puzzle !== today), { puzzle: today, guesses }]
    setHistory(next)
    save('history', next)
  }

  const nav: [ModalName, string][] = [
    ['friends', 'Friends'],
    ['stats', 'Stats'],
    ['help', 'Help'],
  ]

  return (
    <>
      <header className="bg-board text-tar pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4">
          <a href="#/" className="py-2 text-xl leading-none font-extrabold sm:text-2xl">
            Map Guess India
          </a>
          <nav className="-mr-2 flex">
            {nav.map(([name, label]) => (
              <button key={name} className="min-h-12 px-2 font-semibold hover:underline sm:px-3" onClick={() => setModal(name)}>
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {(route.page === 'daily' || isJoin) && (
        <GameScreen
          key={`daily-${today}`}
          puzzle={puzzle}
          saveKey={`daily:${today}`}
          heading={`City #${today}: where am I?`}
          shareTitle={`#${today}`}
          shareUrl={appUrl()}
          onFinish={finishDaily}
          afterGame={
            <>
              <button className="btn-plain" onClick={() => setModal('friends')}>
                See friends' scores
              </button>
              <Countdown />
            </>
          }
        />
      )}
      {route.page === 'past' && !isPastGame && <PastPage today={today} />}
      {route.page === 'past' && isPastGame && (
        <GameScreen
          key={`past-${route.number}`}
          puzzle={dailyPuzzle(route.number!)}
          saveKey={`daily:${route.number}`}
          heading={`City #${route.number}, from ${puzzleDate(route.number!)}`}
          shareTitle={`#${route.number}`}
          shareUrl={appUrl()}
          afterGame={
            <a href="#/past" className="btn-plain">
              More past cities
            </a>
          }
        />
      )}
      {route.page === 'practice' && <Practice key={today} today={today} />}
      {route.page === 'challenge' && (
        <GameScreen
          key={route.cityId}
          puzzle={getPuzzle(route.cityId)!}
          saveKey={`challenge:${route.cityId}`}
          heading="A friend picked this city for you"
          shareTitle="challenge"
          shareUrl={challengeUrl(route.cityId)}
        />
      )}
      {route.page === 'badLink' && (
        <main className="mx-auto max-w-md space-y-4 px-4 py-12">
          <h1 className="text-2xl font-extrabold">This challenge link doesn't work</h1>
          <p className="text-lg">Part of it may be missing. Ask your friend to send it again.</p>
          <a href="#/" className="btn-main">
            Play today's city
          </a>
        </main>
      )}

      <footer className="border-line mx-auto mt-4 flex max-w-5xl flex-wrap gap-3 border-t px-4 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        {route.page !== 'daily' && (
          <a href="#/" className="btn-plain">
            Today's city
          </a>
        )}
        {route.page !== 'practice' && (
          <a href="#/practice" className="btn-plain">
            Practice
          </a>
        )}
        <a href="#/past" className="btn-plain">
          Past cities
        </a>
        <button className="btn-plain" onClick={() => setModal('challenge')}>
          Challenge a friend
        </button>
        <InstallButton onShowSteps={() => setModal('help')} />
      </footer>

      {modal === 'help' && !isJoin && <HelpModal onClose={closeModal} />}
      {modal === 'stats' && <StatsModal history={history} today={today} onClose={closeModal} />}
      {modal === 'challenge' && <ChallengeModal onClose={closeModal} />}
      {(modal === 'friends' || isJoin) && (
        <LeaderboardModal todayScore={todayScore} invite={isJoin ? route.code : undefined} onClose={closeModal} />
      )}
    </>
  )
}

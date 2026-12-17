import { useEffect, useState } from 'react'
import { challengeUrl, modeUrl } from '../domain/challenge'
import { dailyPuzzle, puzzleDate } from '../domain/daily'
import { MODES } from '../domain/modes'
import { getPlace, getPuzzle } from '../domain/places'
import type { DayResult } from '../domain/stats'
import type { ModeId } from '../domain/types'
import { ChallengeModal } from '../features/challenge/ChallengeModal'
import { GameScreen } from '../features/game/GameScreen'
import { HelpModal } from '../features/help/HelpModal'
import { InstallButton } from '../features/install/InstallButton'
import { LeaderboardModal } from '../features/leaderboard/LeaderboardModal'
import { useScoreSync } from '../features/leaderboard/useScoreSync'
import { PastPage } from '../features/past/PastPage'
import { Countdown } from '../features/results/ResultPanel'
import { StatsModal } from '../features/stats/StatsModal'
import { load, modeKey, save } from '../services/storage'
import { ModeSwitch } from './ModeSwitch'
import { Practice } from './Practice'
import { ThemeButton } from './ThemeButton'
import { useRoute } from './useRoute'
import { useToday } from './useToday'

type ModalName = 'help' | 'stats' | 'friends' | 'challenge'

const NAV: [ModalName, string][] = [
  ['friends', 'Friends'],
  ['stats', 'Stats'],
  ['help', 'Help'],
]

const loadHistory = (mode: ModeId) => load<DayResult[]>(modeKey(mode, 'history'), [])

export function App() {
  const route = useRoute()
  const today = useToday()
  const mode = MODES[route.mode]
  const puzzle = dailyPuzzle(mode, today)
  const [histories, setHistories] = useState(() => ({ india: loadHistory('india'), world: loadHistory('world') }))
  const [modal, setModal] = useState<ModalName | null>(() => (load('seenHelp', false) ? null : 'help'))
  useScoreSync(histories, today)

  const history = histories[mode.id]
  const isJoin = route.page === 'join'
  const pastNumber = route.page === 'past' && route.number && route.number < today ? route.number : undefined
  const routeKey = JSON.stringify(route)
  useEffect(() => {
    scrollTo(0, 0)
  }, [routeKey])

  function closeModal() {
    save('seenHelp', true)
    setModal(null)
    if (isJoin) location.hash = `#/${mode.id}`
  }

  function finishDaily(guesses: number | null) {
    const next = [...history.filter((d) => d.puzzle !== today), { puzzle: today, guesses }]
    setHistories({ ...histories, [mode.id]: next })
    save(modeKey(mode.id, 'history'), next)
  }

  return (
    <>
      <header className="bg-board text-tar pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4">
          <a href={`#/${mode.id}`} className="py-2 text-xl leading-none font-extrabold sm:text-2xl">
            Where Am I
          </a>
          <nav className="-mr-2 flex">
            {NAV.map(([name, label]) => (
              <button key={name} className="min-h-12 px-2 font-semibold hover:underline sm:px-3" onClick={() => setModal(name)}>
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 pt-4">
        <ModeSwitch route={route} />
        <ThemeButton />
      </div>

      {(route.page === 'daily' || isJoin) && (
        <GameScreen
          key={`${mode.id}-${today}`}
          puzzle={puzzle}
          saveKey={modeKey(mode.id, `daily:${today}`)}
          heading={`${mode.name} #${today}: which ${getPlace(puzzle.id)!.kind} am I?`}
          shareTitle={`${mode.name} #${today}`}
          shareUrl={modeUrl(mode.id)}
          onFinish={finishDaily}
          afterGame={
            <>
              <button className="btn-plain" onClick={() => setModal('friends')}>
                See friends' scores
              </button>
              <Countdown noun={mode.noun} />
            </>
          }
        />
      )}
      {route.page === 'past' && !pastNumber && <PastPage mode={mode} today={today} />}
      {pastNumber && (
        <GameScreen
          key={`${mode.id}-past-${pastNumber}`}
          puzzle={dailyPuzzle(mode, pastNumber)}
          saveKey={modeKey(mode.id, `daily:${pastNumber}`)}
          heading={`${mode.name} #${pastNumber}, from ${puzzleDate(pastNumber)}: which ${getPlace(dailyPuzzle(mode, pastNumber).id)!.kind} am I?`}
          shareTitle={`${mode.name} #${pastNumber}`}
          shareUrl={modeUrl(mode.id)}
          afterGame={
            <a href={`#/${mode.id}/past`} className="btn-plain">
              More past {mode.nouns}
            </a>
          }
        />
      )}
      {route.page === 'practice' && <Practice key={`${mode.id}-${today}`} mode={mode} today={today} />}
      {route.page === 'challenge' && (
        <GameScreen
          key={route.placeId}
          puzzle={getPuzzle(route.placeId)!}
          saveKey={`challenge:${route.placeId}`}
          heading={`A friend picked this ${getPlace(route.placeId)!.kind} for you`}
          shareTitle={`${mode.name} challenge`}
          shareUrl={challengeUrl(route.placeId)}
        />
      )}
      {route.page === 'badLink' && (
        <main className="mx-auto max-w-md space-y-4 px-4 py-12">
          <h1 className="text-2xl font-extrabold">This challenge link doesn't work</h1>
          <p className="text-lg">Part of it may be missing. Ask your friend to send it again.</p>
          <a href={`#/${mode.id}`} className="btn-main">
            Play today's {mode.noun}
          </a>
        </main>
      )}

      <footer className="border-line mx-auto mt-4 flex max-w-5xl flex-wrap gap-3 border-t px-4 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        {route.page !== 'daily' && (
          <a href={`#/${mode.id}`} className="btn-plain">
            Today's {mode.noun}
          </a>
        )}
        {route.page !== 'practice' && (
          <a href={`#/${mode.id}/practice`} className="btn-plain">
            Practice
          </a>
        )}
        <a href={`#/${mode.id}/past`} className="btn-plain">
          Past {mode.nouns}
        </a>
        <button className="btn-plain" onClick={() => setModal('challenge')}>
          Challenge a friend
        </button>
        <InstallButton onShowSteps={() => setModal('help')} />
      </footer>

      {modal === 'help' && !isJoin && <HelpModal mode={mode} onClose={closeModal} />}
      {modal === 'stats' && <StatsModal mode={mode} history={history} today={today} onClose={closeModal} />}
      {modal === 'challenge' && <ChallengeModal mode={mode} onClose={closeModal} />}
      {(modal === 'friends' || isJoin) && (
        <LeaderboardModal
          mode={mode}
          todayScore={history.find((d) => d.puzzle === today)}
          invite={isJoin ? route.code : undefined}
          onClose={closeModal}
        />
      )}
    </>
  )
}

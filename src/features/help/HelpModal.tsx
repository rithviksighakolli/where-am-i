import { Modal } from '../../components/Modal'
import type { Mode } from '../../domain/modes'

const km = (n: number) => `${n.toLocaleString('en-IN')} km`

export function HelpModal({ mode, onClose }: { mode: Mode; onClose: () => void }) {
  const scale = [
    ['bg-near', `Within ${km(mode.near)}`],
    ['bg-warm', `Within ${km(mode.warm)}`],
    ['bg-far', `Further than ${km(mode.warm)}`],
  ] as const
  return (
    <Modal title="How to play" onClose={onClose}>
      <div className="space-y-4 text-lg leading-snug">
        <p>
          {mode.id === 'india'
            ? 'Guess the mystery Indian city in six tries. Everyone gets the same city each day.'
            : 'Guess the mystery place in six tries. Some days it is a country, some days a famous landmark: the question tells you which. Everyone gets the same one each day.'}
        </p>
        <p>
          A wrong guess unlocks an easier clue. It also tells you how far away the answer is and which way to go:{' '}
          <strong className="whitespace-nowrap">420 km ↙</strong> means it is 420 km to the south-west of your guess.
          {mode.id === 'world' && ' Countries are measured from middle to middle.'}
        </p>
        <p>Switch between India and World at the top of the page. Each has its own daily puzzle, streak and stats.</p>
        <ul className="space-y-1">
          {scale.map(([colour, label]) => (
            <li key={label} className="flex items-center gap-3">
              <span className={`size-4 rounded-sm ${colour}`} />
              {label}
            </li>
          ))}
        </ul>
        <div className="border-line border-t pt-4">
          <h3 className="font-extrabold">Keep it on your phone</h3>
          <p>
            <strong>Android:</strong> open the Chrome menu and choose Add to Home screen.
          </p>
          <p>
            <strong>iPhone:</strong> tap Share in Safari, then Add to Home Screen.
          </p>
        </div>
        <p className="text-soft border-line border-t pt-4 text-sm">
          City outlines © <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.
          City coordinates from <a className="underline" href="https://www.geonames.org">GeoNames</a> (CC BY 4.0). Map of India from{' '}
          <a className="underline" href="https://github.com/datameet/maps">DataMeet</a>. World map from{' '}
          <a className="underline" href="https://www.naturalearthdata.com">Natural Earth</a>, with borders as India draws them. Landmark
          locations from <a className="underline" href="https://www.wikidata.org">Wikidata</a>.
        </p>
      </div>
    </Modal>
  )
}

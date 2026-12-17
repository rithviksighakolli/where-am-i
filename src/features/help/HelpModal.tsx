import { Modal } from '../../components/Modal'

const SCALE = [
  ['bg-near', 'Within 250 km'],
  ['bg-warm', 'Within 750 km'],
  ['bg-far', 'Further than 750 km'],
] as const

export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="How to play" onClose={onClose}>
      <div className="space-y-4 text-lg leading-snug">
        <p>Guess the mystery Indian city in six tries. Everyone gets the same city each day.</p>
        <p>
          A wrong guess unlocks an easier clue. It also tells you how far away the city is and which way to go:{' '}
          <strong className="whitespace-nowrap">420 km ↙</strong> means it is 420 km to the south-west of your guess.
        </p>
        <ul className="space-y-1">
          {SCALE.map(([colour, label]) => (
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
          Coordinates from <a className="underline" href="https://www.geonames.org">GeoNames</a> (CC BY 4.0). Map of India from{' '}
          <a className="underline" href="https://github.com/datameet/maps">DataMeet</a>.
        </p>
      </div>
    </Modal>
  )
}

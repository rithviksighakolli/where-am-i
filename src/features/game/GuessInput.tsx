import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { PLURAL, searchPlaces } from '../../domain/places'
import type { Place, PlaceKind } from '../../domain/types'

interface Props {
  kind: PlaceKind
  used: string[]
  left: number
  onGuess: (place: Place) => void
}

export function GuessInput({ kind, used, left, onGuess }: Props) {
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const listId = useId()
  const matches = searchPlaces(text, kind, used)
  const hasText = text.trim() !== ''
  const alreadyUsed = hasText && !matches.length && searchPlaces(text, kind).length > 0

  function choose(place: Place) {
    onGuess(place)
    setText('')
    setActive(0)
    input.current?.focus()
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      if (matches.length) setActive((active + step + matches.length) % matches.length)
    } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      const match = matches[active]
      if (match) choose(match.place)
    } else if (e.key === 'Escape') setText('')
  }

  return (
    <div className="relative">
      <label htmlFor={`${listId}-input`} className="mb-1 flex justify-between font-semibold">
        Your guess
        <span className="text-soft font-normal">{left === 1 ? 'Last guess' : `${left} guesses left`}</span>
      </label>
      <input
        id={`${listId}-input`}
        ref={input}
        className="field"
        role="combobox"
        aria-expanded={matches.length > 0}
        aria-controls={listId}
        aria-activedescendant={matches.length ? `${listId}-${active}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        placeholder={`Type a ${kind}`}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setActive(0)
        }}
        onKeyDown={onKeyDown}
      />
      {hasText && (
        <div className="bg-card border-line absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-md border shadow-lg">
          <ul id={listId} role="listbox" aria-label={`Matching ${PLURAL[kind]}`}>
            {matches.map(({ place, alias }, i) => (
              <li
                key={place.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onPointerMove={() => setActive(i)}
                // Keeps focus, and so the phone keyboard, in the input.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(place)}
                className="aria-selected:bg-board aria-selected:text-tar flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3"
              >
                <span className="font-semibold">
                  {place.name}
                  {alias && <span className="font-normal"> ({alias})</span>}
                </span>
                <span className="truncate text-sm opacity-75">{place.region}</span>
              </li>
            ))}
          </ul>
          {!matches.length && (
            <p className="text-soft p-3">
              {alreadyUsed ? 'You already guessed that one.' : `No ${kind} by that name in the game. Try another.`}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

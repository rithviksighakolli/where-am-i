import { useSyncExternalStore } from 'react'

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>
}

let pending: InstallPrompt | null = null
const listeners = new Set<() => void>()
function setPending(value: InstallPrompt | null) {
  pending = value
  listeners.forEach((l) => l())
}

// Chrome offers this once, soon after loading, so listen before React starts.
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  setPending(e as InstallPrompt)
})
addEventListener('appinstalled', () => setPending(null))

const isInstalled = () => matchMedia('(display-mode: standalone)').matches
const isApplePhone = () => /iPhone|iPad/.test(navigator.userAgent)

/** Installs directly where the browser allows it. iPhones only allow it by hand, so there it opens the steps. */
export function InstallButton({ onShowSteps }: { onShowSteps: () => void }) {
  const prompt = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => pending,
  )
  if (isInstalled() || (!prompt && !isApplePhone())) return null

  async function install() {
    if (!prompt) return onShowSteps()
    await prompt.prompt()
    setPending(null) // A prompt can only be used once.
  }

  return (
    <button className="btn-plain" onClick={install}>
      Install app
    </button>
  )
}

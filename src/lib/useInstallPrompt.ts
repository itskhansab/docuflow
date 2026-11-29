import { useCallback, useEffect, useState } from 'react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<(available: boolean) => void>()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event as BeforeInstallPromptEvent
    listeners.forEach((listener) => listener(true))
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    listeners.forEach((listener) => listener(false))
  })
}

export function useInstallPrompt() {
  const [available, setAvailable] = useState(Boolean(deferredPrompt))
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    const listener = (value: boolean) => setAvailable(value)
    listeners.add(listener)
    if (window.matchMedia('(display-mode: standalone)').matches) setInstalled(true)
    return () => {
      listeners.delete(listener)
    }
  }, [])

  const install = useCallback(async () => {
    if (!deferredPrompt) return false
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === 'accepted') {
      setInstalled(true)
      setAvailable(false)
      deferredPrompt = null
      return true
    }
    return false
  }, [])

  return { available: available && !installed, installed, install }
}

import { useCallback, useEffect, useState, type JSX } from 'react'
import { AnimatePresence, useReducedMotion } from 'framer-motion'
import TranslatorBar from './components/TranslatorBar'
import SettingsPanel from './components/SettingsPanel'
import type { AppSettings } from '@shared/types'

function App(): JSX.Element {
  const [expanded, setExpanded] = useState(false)
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    window.api.getSettings().then(setSettings)
  }, [])

  const toggleSettings = useCallback((): void => {
    setExpanded((previous) => {
      const next = !previous
      window.api.setExpanded(next, Boolean(prefersReducedMotion))
      return next
    })
  }, [prefersReducedMotion])

  const closeSettings = useCallback((): void => {
    setExpanded(false)
    window.api.setExpanded(false, Boolean(prefersReducedMotion))
  }, [prefersReducedMotion])

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden rounded-2xl border border-border bg-card/90 shadow-2xl backdrop-blur-xl">
      <TranslatorBar settingsOpen={expanded} onToggleSettings={toggleSettings} />
      <AnimatePresence>
        {expanded && settings && (
          <SettingsPanel
            settings={settings}
            reducedMotion={Boolean(prefersReducedMotion)}
            onSettingsChange={setSettings}
            onClose={closeSettings}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

export default App

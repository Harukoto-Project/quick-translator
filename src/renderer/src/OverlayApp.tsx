import { useCallback, useEffect, useState, type JSX } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, Loader2, MessageSquareOff, X } from 'lucide-react'
import { Button } from './components/ui/button'
import { cn } from '@renderer/lib/utils'
import type { CaptureStatusMessage } from '@shared/types'

export default function OverlayApp(): JSX.Element {
  const [message, setMessage] = useState<CaptureStatusMessage>({ status: 'loading' })
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    return window.api.onCaptureUpdate(setMessage)
  }, [])

  const close = useCallback((): void => {
    window.api.closeOverlay()
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [close])

  const transition = prefersReducedMotion
    ? { duration: 0.15, ease: 'linear' as const }
    : { type: 'spring' as const, damping: 22, stiffness: 260 }
  const initial = prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -8 }
  const animate = prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }
  const exit = prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }

  return (
    <div className="flex max-h-screen w-screen flex-col overflow-hidden p-2">
      <div className="flex max-h-full flex-col overflow-hidden rounded-2xl border border-border bg-card/90 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <h2 className="text-xs font-semibold tracking-tight text-muted-foreground">画面翻訳</h2>
          <Button
            size="icon"
            variant="ghost"
            className="size-6 rounded-full"
            onClick={close}
            aria-label="閉じる"
          >
            <X className="size-3.5" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <AnimatePresence mode="wait">
            {message.status === 'loading' && (
              <motion.div
                key="loading"
                initial={initial}
                animate={animate}
                exit={exit}
                transition={transition}
                className="flex flex-col items-center justify-center gap-2 py-6 text-muted-foreground"
              >
                <Loader2 className="size-5 animate-spin" />
                <p className="text-xs">VRChatの画面を解析しています...</p>
              </motion.div>
            )}

            {message.status === 'error' && (
              <motion.div
                key="error"
                initial={initial}
                animate={animate}
                exit={exit}
                transition={transition}
                className="flex flex-col items-center justify-center gap-2 py-6 text-center text-destructive"
              >
                <AlertTriangle className="size-5" />
                <p className="text-xs">{message.message}</p>
              </motion.div>
            )}

            {message.status === 'done' && message.entries.length === 0 && (
              <motion.div
                key="empty"
                initial={initial}
                animate={animate}
                exit={exit}
                transition={transition}
                className="flex flex-col items-center justify-center gap-2 py-6 text-muted-foreground"
              >
                <MessageSquareOff className="size-5" />
                <p className="text-xs">チャット表示が見つかりませんでした。</p>
              </motion.div>
            )}

            {message.status === 'done' && message.entries.length > 0 && (
              <motion.div
                key="entries"
                initial={initial}
                animate={animate}
                exit={exit}
                transition={transition}
                className="flex flex-col gap-2"
              >
                {message.entries.map((entry, index) => (
                  <div
                    key={`${entry.speaker ?? 'unknown'}-${index}`}
                    className={cn(
                      'flex flex-col gap-1 rounded-lg border border-border bg-popover/70 px-3 py-2'
                    )}
                  >
                    {entry.speaker && (
                      <span className="inline-flex w-fit items-center rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-medium text-primary">
                        {entry.speaker}
                      </span>
                    )}
                    <p className="text-sm leading-snug text-foreground">{entry.translated}</p>
                    <p className="text-xs leading-snug text-muted-foreground">{entry.original}</p>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

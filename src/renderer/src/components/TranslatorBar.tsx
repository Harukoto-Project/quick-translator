import { useCallback, useEffect, useRef, useState, type JSX, type KeyboardEvent } from 'react'
import { motion, useAnimate, useReducedMotion } from 'framer-motion'
import { AlertCircle, Check, GripVertical, Loader2, Send, Settings2 } from 'lucide-react'
import { Input } from './ui/input'
import { Button } from './ui/button'
import { cn } from '@renderer/lib/utils'
import { dragRegionStyle } from '@renderer/lib/dragRegion'

type SendStatus = 'idle' | 'sending' | 'sent' | 'error'

interface TranslatorBarProps {
  settingsOpen: boolean
  onToggleSettings: () => void
}

export default function TranslatorBar({
  settingsOpen,
  onToggleSettings
}: TranslatorBarProps): JSX.Element {
  const [text, setText] = useState('')
  const [status, setStatus] = useState<SendStatus>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const statusTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [shakeScope, animateShake] = useAnimate()
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    return window.api.onFocusInput(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    })
  }, [])

  const flashStatus = useCallback(
    (next: SendStatus, holdMs = 1400): void => {
      setStatus(next)
      if (next === 'error' && !prefersReducedMotion) {
        void animateShake(shakeScope.current, { x: [0, -6, 6, -4, 4, 0] }, { duration: 0.4, ease: 'easeInOut' })
      }
      if (statusTimeout.current) clearTimeout(statusTimeout.current)
      statusTimeout.current = setTimeout(() => setStatus('idle'), holdMs)
    },
    [animateShake, shakeScope, prefersReducedMotion]
  )

  const handleSend = useCallback(async (): Promise<void> => {
    const value = text.trim()
    if (!value || status === 'sending') return

    setStatus('sending')
    const result = await window.api.translateAndSend(value)
    if (result.ok) {
      setText('')
      flashStatus('sent')
    } else {
      setErrorMessage(result.error)
      flashStatus('error', 2200)
    }
  }, [text, status, flashStatus])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>): void => {
      if (event.key === 'Enter') {
        event.preventDefault()
        void handleSend()
      }
    },
    [handleSend]
  )

  return (
    <div className="flex h-14 shrink-0 items-center gap-2 px-2">
      <div
        style={dragRegionStyle}
        className="flex h-8 w-5 shrink-0 cursor-grab items-center justify-center text-muted-foreground/60 active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </div>

      <motion.div ref={shakeScope} className="relative flex-1">
        <Input
          ref={inputRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="翻訳してVRChatへ送信..."
          className={cn(
            'h-9 rounded-full pr-8 transition-shadow',
            status === 'error' && 'border-destructive ring-2 ring-destructive'
          )}
          maxLength={500}
        />
        {status !== 'idle' && (
          <span
            title={status === 'error' ? errorMessage : undefined}
            className={cn(
              'pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2',
              status === 'error' && 'text-destructive',
              status === 'sent' && 'text-emerald-400',
              status === 'sending' && 'text-primary'
            )}
          >
            {status === 'sending' && <Loader2 className="size-4 animate-spin" />}
            {status === 'sent' && <Check className="size-4" />}
            {status === 'error' && <AlertCircle className="size-4" />}
          </span>
        )}
      </motion.div>

      <motion.div whileTap={{ scale: 0.9 }}>
        <Button
          size="icon"
          className="size-9 rounded-full"
          onClick={() => void handleSend()}
          disabled={!text.trim() || status === 'sending'}
          aria-label="送信"
        >
          <Send className="size-4" />
        </Button>
      </motion.div>

      <motion.div whileTap={{ scale: 0.9 }}>
        <Button
          size="icon"
          variant={settingsOpen ? 'secondary' : 'ghost'}
          className="size-9 rounded-full"
          onClick={onToggleSettings}
          aria-label="設定"
        >
          <Settings2 className="size-4" />
        </Button>
      </motion.div>
    </div>
  )
}

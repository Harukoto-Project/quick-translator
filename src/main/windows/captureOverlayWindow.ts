import { BrowserWindow, screen } from 'electron'
import { join } from 'node:path'
import { is } from '@electron-toolkit/utils'
import { getAppIcon } from '../assets/icon'
import type { CaptureStatusMessage, ChatTranslationEntry } from '@shared/types'

export const OVERLAY_WIDTH = 440
export const OVERLAY_MAX_HEIGHT = 420

const SCREEN_MARGIN_TOP = 32
const AUTO_HIDE_MS = 14000

let overlayWindowRef: BrowserWindow | null = null
let autoHideTimer: NodeJS.Timeout | null = null

function clearAutoHideTimer(): void {
  if (autoHideTimer) {
    clearTimeout(autoHideTimer)
    autoHideTimer = null
  }
}

function getOrCreateOverlayWindow(): BrowserWindow {
  if (overlayWindowRef && !overlayWindowRef.isDestroyed()) {
    return overlayWindowRef
  }

  const { workArea } = screen.getPrimaryDisplay()
  const x = Math.round(workArea.x + (workArea.width - OVERLAY_WIDTH) / 2)
  const y = workArea.y + SCREEN_MARGIN_TOP

  const window = new BrowserWindow({
    x,
    y,
    width: OVERLAY_WIDTH,
    height: OVERLAY_MAX_HEIGHT,
    resizable: false,
    frame: false,
    transparent: true,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: false,
    show: false,
    icon: getAppIcon(256),
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      sandbox: false
    }
  })

  window.setAlwaysOnTop(true, 'screen-saver')
  window.setIgnoreMouseEvents(false)

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    window.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/overlay.html`)
  } else {
    window.loadFile(join(__dirname, '../renderer/overlay.html'))
  }

  window.on('closed', () => {
    overlayWindowRef = null
  })

  overlayWindowRef = window
  return window
}

function sendStatus(message: CaptureStatusMessage): void {
  const window = getOrCreateOverlayWindow()
  if (!window.isVisible()) window.showInactive()
  window.webContents.send('quick-translator:capture-status', message)
}

export function showCaptureLoading(): void {
  clearAutoHideTimer()
  sendStatus({ status: 'loading' })
}

export function showCaptureError(message: string): void {
  sendStatus({ status: 'error', message })
  scheduleAutoHide()
}

export function showCaptureResult(entries: ChatTranslationEntry[]): void {
  sendStatus({ status: 'done', entries })
  scheduleAutoHide()
}

function scheduleAutoHide(): void {
  clearAutoHideTimer()
  autoHideTimer = setTimeout(() => {
    hideOverlay()
  }, AUTO_HIDE_MS)
}

export function hideOverlay(): void {
  clearAutoHideTimer()
  if (overlayWindowRef && !overlayWindowRef.isDestroyed() && overlayWindowRef.isVisible()) {
    overlayWindowRef.hide()
  }
}

import { BrowserWindow, screen } from 'electron'
import { join } from 'node:path'
import { is } from '@electron-toolkit/utils'
import { getAppIcon } from '../assets/icon'
import { WindowHeightSpring } from '../windowAnimator'

export const WIDGET_WIDTH = 380
export const COLLAPSED_HEIGHT = 56
export const EXPANDED_HEIGHT = 540

const SCREEN_MARGIN = 40

let heightSpring: WindowHeightSpring | null = null
let widgetWindowRef: BrowserWindow | null = null

export function createWidgetWindow(): BrowserWindow {
  const { workArea } = screen.getPrimaryDisplay()
  const x = Math.round(workArea.x + workArea.width - WIDGET_WIDTH - SCREEN_MARGIN)
  const y = workArea.y + SCREEN_MARGIN

  const window = new BrowserWindow({
    x,
    y,
    width: WIDGET_WIDTH,
    height: COLLAPSED_HEIGHT,
    minWidth: WIDGET_WIDTH,
    maxWidth: WIDGET_WIDTH,
    minHeight: COLLAPSED_HEIGHT,
    resizable: false,
    frame: false,
    transparent: true,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    icon: getAppIcon(256),
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      sandbox: false
    }
  })

  window.setAlwaysOnTop(true, 'floating')

  widgetWindowRef = window
  heightSpring = new WindowHeightSpring(window, { dampingRatio: 0.8, response: 0.3 })

  window.on('ready-to-show', () => window.show())

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    window.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    window.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return window
}

export function setWidgetExpanded(
  expanded: boolean,
  options?: { reducedMotion?: boolean; onSettle?: () => void }
): void {
  const targetHeight = expanded ? EXPANDED_HEIGHT : COLLAPSED_HEIGHT

  if (options?.reducedMotion) {
    heightSpring?.stop()
    if (widgetWindowRef && !widgetWindowRef.isDestroyed()) {
      widgetWindowRef.setBounds({ ...widgetWindowRef.getBounds(), height: targetHeight })
    }
    options.onSettle?.()
    return
  }

  heightSpring?.animateTo(targetHeight, options?.onSettle)
}

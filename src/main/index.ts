import { app, globalShortcut } from 'electron'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import { createWidgetWindow } from './windows/widgetWindow'
import { showCaptureError, showCaptureLoading, showCaptureResult } from './windows/captureOverlayWindow'
import { createTray } from './tray'
import { registerIpcHandlers } from './ipc'
import { getAppConfig } from './config/appConfig'
import { getApiKeys } from './config/rootConfig'
import { CaptureError, captureVRChatWindow } from './services/capture'
import { VisionTranslationError, translateScreenshot } from './services/translator'

const FOCUS_SHORTCUT = 'CommandOrControl+Space'
const CAPTURE_SHORTCUT = 'Alt+Space'

let isQuitting = false
let isCapturing = false

async function runScreenCaptureTranslation(): Promise<void> {
  if (isCapturing) return
  isCapturing = true
  showCaptureLoading()

  try {
    const imagePng = await captureVRChatWindow()
    const [appConfig, apiKeys] = await Promise.all([getAppConfig(), getApiKeys()])
    // 画面上の相手のメッセージは target 言語で書かれているため、テキストボックス翻訳
    // (source→target) とは逆方向 (target→source) に翻訳する。
    const entries = await translateScreenshot({
      imagePng,
      source: appConfig.target,
      target: appConfig.source,
      prompt: appConfig.prompt,
      provider: appConfig.provider,
      model: appConfig.provider === 'local' ? appConfig.localModel : appConfig.model,
      apiKey: apiKeys[appConfig.provider],
      baseUrl: appConfig.provider === 'local' ? appConfig.localBaseUrl : ''
    })
    showCaptureResult(entries)
  } catch (error) {
    const message =
      error instanceof CaptureError || error instanceof VisionTranslationError
        ? error.message
        : error instanceof Error
          ? error.message
          : String(error)
    showCaptureError(message)
  } finally {
    isCapturing = false
  }
}

const gotSingleInstanceLock = app.requestSingleInstanceLock()

if (!gotSingleInstanceLock) {
  app.quit()
} else {
  app.whenReady().then(() => {
    electronApp.setAppUserModelId('com.harukotoproject.quicktranslator')

    app.on('browser-window-created', (_event, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    const widgetWindow = createWidgetWindow()
    registerIpcHandlers()

    widgetWindow.on('close', (event) => {
      if (isQuitting) return
      event.preventDefault()
      widgetWindow.hide()
    })

    createTray(widgetWindow, () => {
      isQuitting = true
      app.quit()
    })

    app.on('second-instance', () => {
      widgetWindow.show()
      widgetWindow.focus()
    })

    const focused = globalShortcut.register(FOCUS_SHORTCUT, () => {
      if (widgetWindow.isDestroyed()) return
      if (!widgetWindow.isVisible()) widgetWindow.show()
      widgetWindow.focus()
      widgetWindow.webContents.send('quick-translator:focus-input')
    })

    if (!focused) {
      console.warn(`グローバルショートカット ${FOCUS_SHORTCUT} の登録に失敗しました。`)
    }

    const captureRegistered = globalShortcut.register(CAPTURE_SHORTCUT, () => {
      void runScreenCaptureTranslation()
    })

    if (!captureRegistered) {
      console.warn(`グローバルショートカット ${CAPTURE_SHORTCUT} の登録に失敗しました。`)
    }
  })

  app.on('before-quit', () => {
    isQuitting = true
  })

  app.on('will-quit', () => {
    globalShortcut.unregisterAll()
  })
}
